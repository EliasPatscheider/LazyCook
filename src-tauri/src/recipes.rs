use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
#[path = "pantry.rs"]
mod pantry;

type Result<T> = std::result::Result<T, String>;

fn storage_error(e: rusqlite::Error) -> String {
    eprintln!("LazyCook SQLite: {e}");
    "Datenbankfehler. Bitte prüfe den Gerätespeicher.".into()
}

#[derive(Deserialize, Serialize)]
struct Recipe {
    id: i64,
    favorite: bool,
    #[serde(flatten)]
    fields: Fields,
}

#[derive(Deserialize, Serialize)]
pub struct Fields {
    name: String,
    minutes: i64,
    cuisine: String,
    ingredients: String,
    steps: String,
    #[serde(default)]
    first_use: Vec<usize>,
}

impl Fields {
    fn validate(&mut self) -> Result<()> {
        for s in [
            &mut self.name,
            &mut self.ingredients,
            &mut self.steps,
            &mut self.cuisine,
        ] {
            *s = s.trim().to_owned();
        }
        if self.name.is_empty() || self.ingredients.is_empty() || self.steps.is_empty() {
            return Err("Bitte Name, Zutaten und Zubereitung ausfüllen.".into());
        }
        if !(1..=9999).contains(&self.minutes)
            || self.name.encode_utf16().count() > 100
            || self.cuisine.encode_utf16().count() > 50
        {
            return Err("Bitte Dauer, Name und Küche prüfen.".into());
        }
        if !self.first_use.is_empty() {
            let count = |text: &str| text.lines().filter(|line| !line.trim().is_empty()).count();
            let steps = count(&self.steps);
            if self.first_use.len() != count(&self.ingredients)
                || self.first_use.iter().any(|&step| step > steps)
            {
                return Err("Bitte die Zuordnung der Zutaten prüfen.".into());
            }
        }
        Ok(())
    }
}

#[derive(Serialize)]
struct Entry {
    id: i64,
    name: String,
    minutes: i64,
    cuisine: String,
    favorite: bool,
    #[serde(skip)]
    search: String,
    #[serde(skip)]
    ingredients_start: usize,
}

impl Entry {
    fn new(id: i64, favorite: bool, fields: Fields) -> Self {
        let mut search = format!("{}\n{}\n", fields.name, fields.cuisine).to_lowercase();
        let ingredients_start = search.len();
        search.push_str(&fields.ingredients.to_lowercase());
        Self {
            ingredients_start,
            id,
            favorite,
            name: fields.name,
            minutes: fields.minutes,
            cuisine: fields.cuisine,
            search,
        }
    }
}

#[derive(Deserialize)]
pub struct Filter {
    query: String,
    favorites: bool,
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "camelCase")]
pub enum Request {
    Status,
    Init {
        legacy: Option<String>,
    },
    List {
        filter: Filter,
        limit: usize,
    },
    Detail {
        id: i64,
    },
    Suggest {
        items: Vec<String>,
        limit: usize,
    },
    Pick {
        filter: Filter,
        previous: Option<i64>,
    },
    Save {
        id: Option<i64>,
        fields: Fields,
    },
    Favorite {
        id: i64,
        favorite: bool,
    },
    Delete {
        id: i64,
    },
}

pub struct Store {
    db: Connection,
    entries: Vec<Entry>,
    ready: bool,
}

impl Store {
    pub fn new(db: Connection) -> Self {
        Self {
            db,
            entries: Vec::new(),
            ready: false,
        }
    }

    fn version(&self) -> Result<i64> {
        self.db
            .query_row("PRAGMA user_version", [], |row| row.get(0))
            .map_err(storage_error)
    }

    fn initialize(&mut self, legacy: Option<String>) -> Result<()> {
        if self.ready {
            return Ok(());
        }
        let version = self.version()?;
        if version > 2 {
            return Err("Unbekannte Datenbankversion.".into());
        }
        if version < 2 {
            let tx = self.db.transaction().map_err(storage_error)?;
            if version == 0 {
                tx.execute_batch(include_str!("../migrations/001_recipes.sql"))
                    .map_err(storage_error)?;
            }
            tx.execute_batch(include_str!("../migrations/002_first_use.sql"))
                .map_err(storage_error)?;
            if version == 0 {
                let raw = legacy.as_deref().unwrap_or(include_str!("samples.json"));
                let recipes: Vec<Recipe> = serde_json::from_str(raw)
                    .map_err(|_| "Die bisherige Sammlung ist beschädigt.")?;
                {
                    let mut insert = tx.prepare("INSERT INTO recipes(id,position,name,minutes,cuisine,ingredients,steps,favorite,first_use)
                        VALUES(?,?,?,?,?,?,?,?,?)").map_err(storage_error)?;
                    for (i, mut r) in recipes.into_iter().enumerate() {
                        if r.id.unsigned_abs() > 9_007_199_254_740_991 {
                            return Err("Ungültige Rezept-ID.".into());
                        }
                        let f = &mut r.fields;
                        f.validate()?;
                        insert
                            .execute(params![
                                r.id,
                                -(i as i64),
                                f.name,
                                f.minutes,
                                f.cuisine,
                                f.ingredients,
                                f.steps,
                                r.favorite,
                                json!(f.first_use).to_string()
                            ])
                            .map_err(storage_error)?;
                    }
                }
            } else {
                // Only backfill unchanged sample text. Custom recipes remain unassigned.
                let samples: Vec<Recipe> = serde_json::from_str(include_str!("samples.json"))
                    .map_err(|_| "Invalid sample data")?;
                for sample in samples {
                    let f = sample.fields;
                    tx.execute(
                        "UPDATE recipes SET first_use=? WHERE id=? AND ingredients=? AND steps=?",
                        params![
                            json!(f.first_use).to_string(),
                            sample.id,
                            f.ingredients,
                            f.steps
                        ],
                    )
                    .map_err(storage_error)?;
                }
            }
            tx.commit().map_err(storage_error)?;
        }
        let mut stmt = self.db.prepare("SELECT id,favorite,name,minutes,cuisine,ingredients FROM recipes ORDER BY position")
            .map_err(storage_error)?;
        self.entries = stmt
            .query_map([], |r| {
                Ok(Entry::new(
                    r.get(0)?,
                    r.get(1)?,
                    Fields {
                        name: r.get(2)?,
                        minutes: r.get(3)?,
                        cuisine: r.get(4)?,
                        ingredients: r.get(5)?,
                        steps: String::new(),
                        first_use: Vec::new(),
                    },
                ))
            })
            .map_err(storage_error)?
            .collect::<rusqlite::Result<_>>()
            .map_err(storage_error)?;
        self.ready = true;
        Ok(())
    }

    fn matches(&self, filter: Filter) -> impl Iterator<Item = &Entry> {
        let term = filter.query.trim().to_lowercase();
        self.entries
            .iter()
            .rev()
            .filter(move |e| (!filter.favorites || e.favorite) && e.search.contains(&term))
    }

    fn detail(&self, id: i64) -> Result<Value> {
        let mut stmt = self
            .db
            .prepare_cached(
                "SELECT name,minutes,cuisine,ingredients,steps,favorite,first_use FROM recipes WHERE id=?",
            )
            .map_err(storage_error)?;
        stmt.query_row([id], |row| {
            let raw: Option<String> = row.get(6)?;
            let first_use = serde_json::from_str(raw.as_deref().unwrap_or("[]")).map_err(|e| {
                rusqlite::Error::FromSqlConversionFailure(
                    6,
                    rusqlite::types::Type::Text,
                    Box::new(e),
                )
            })?;
            Ok(json!(Recipe {
                id,
                favorite: row.get(5)?,
                fields: Fields {
                    name: row.get(0)?,
                    minutes: row.get(1)?,
                    cuisine: row.get(2)?,
                    ingredients: row.get(3)?,
                    steps: row.get(4)?,
                    first_use,
                }
            }))
        })
        .map_err(storage_error)
    }

    fn index(&self, id: i64) -> Result<usize> {
        self.entries
            .iter()
            .position(|e| e.id == id)
            .ok_or_else(|| "Rezept nicht gefunden.".into())
    }

    pub fn handle(&mut self, request: Request) -> Result<Value> {
        use Request::*;
        match request {
            Status => return Ok(json!(self.version()?)),
            Init { legacy } => self.initialize(legacy)?,
            _ if !self.ready => return Err("Sammlung nicht geladen.".into()),
            List { filter, limit } => {
                let mut rows = Vec::new();
                let mut count = 0;
                for e in self.matches(filter) {
                    if count < limit {
                        rows.push(e);
                    }
                    count += 1;
                }
                return Ok(json!({"rows":rows,"count":count,"total":self.entries.len(),
                    "favorites":self.entries.iter().filter(|e|e.favorite).count()}));
            }
            Detail { id } => return self.detail(id),
            Suggest { items, limit } => {
                let (matches, ideas) = pantry::suggest(
                    self.entries
                        .iter()
                        .rev()
                        .map(|e| (&e.search[e.ingredients_start..], e)),
                    &items,
                );
                let count = matches.len();
                let rows: Vec<_> = matches
                    .into_iter()
                    .take(limit)
                    .map(|m| {
                        json!({
                            "id":m.recipe.id, "name":m.recipe.name, "minutes":m.recipe.minutes,
                            "total":m.total, "missing":m.missing
                        })
                    })
                    .collect();
                return Ok(json!({"rows":rows,"count":count,"ideas":ideas}));
            }
            Pick { filter, previous } => {
                let mut ids = self.matches(filter).map(|e| e.id).collect::<Vec<_>>();
                if ids.len() > 1
                    && let Some(prev) = previous
                    && let Some(i) = ids.iter().position(|&id| id == prev)
                {
                    ids.swap_remove(i);
                }
                if ids.is_empty() {
                    return Ok(Value::Null);
                }
                return self.detail(ids[fastrand::usize(..ids.len())]);
            }
            Save { id, mut fields } => {
                fields.validate()?;
                let f = &fields;
                let uses = json!(f.first_use).to_string();
                if let Some(id) = id {
                    let i = self.index(id)?;
                    self.db.execute("UPDATE recipes SET name=?,minutes=?,cuisine=?,ingredients=?,steps=?,first_use=? WHERE id=?",
                        params![f.name,f.minutes,f.cuisine,f.ingredients,f.steps,uses,id]).map_err(storage_error)?;
                    self.entries[i] = Entry::new(id, self.entries[i].favorite, fields);
                } else {
                    self.db.execute("INSERT INTO recipes(position,name,minutes,cuisine,ingredients,steps,first_use,favorite)
                        VALUES((SELECT coalesce(max(position),0)+1 FROM recipes),?,?,?,?,?,?,0)",
                        params![f.name,f.minutes,f.cuisine,f.ingredients,f.steps,uses]).map_err(storage_error)?;
                    self.entries
                        .push(Entry::new(self.db.last_insert_rowid(), false, fields));
                }
            }
            Favorite { id, favorite } => {
                let i = self.index(id)?;
                self.db
                    .execute(
                        "UPDATE recipes SET favorite=? WHERE id=?",
                        params![favorite, id],
                    )
                    .map_err(storage_error)?;
                self.entries[i].favorite = favorite;
            }
            Delete { id } => {
                let i = self.index(id)?;
                self.db
                    .execute("DELETE FROM recipes WHERE id=?", [id])
                    .map_err(storage_error)?;
                self.entries.remove(i);
            }
        }
        Ok(Value::Null)
    }
}

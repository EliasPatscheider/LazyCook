use std::collections::{HashMap, HashSet};

pub struct Match<T> {
    pub recipe: T,
    pub total: usize,
    pub missing: Vec<String>,
}

// Recipe text comes from the lowercase search index. Keep compounds intact:
// "Öl" and "Olivenöl" can represent different requirements.
fn key(text: &str) -> String {
    text.split(|c: char| !c.is_alphabetic())
        .filter(|w| !w.is_empty())
        .skip_while(|w| {
            matches!(
                *w,
                "g" | "kg"
                    | "mg"
                    | "ml"
                    | "cl"
                    | "l"
                    | "el"
                    | "tl"
                    | "gramm"
                    | "liter"
                    | "stück"
                    | "prise"
                    | "prisen"
                    | "dose"
                    | "dosen"
                    | "bund"
                    | "packung"
                    | "tasse"
                    | "etwas"
                    | "ca"
                    | "bio"
                    | "große"
                    | "großer"
                    | "großes"
                    | "kleine"
                    | "kleiner"
                    | "kleines"
                    | "frisch"
                    | "frische"
                    | "frischer"
                    | "frisches"
                    | "gehackte"
                    | "gehackter"
                    | "geriebener"
                    | "geriebene"
                    | "gegarter"
                    | "ausgedrückter"
                    | "heiße"
                    | "warme"
                    | "gehackt"
                    | "gewürfelt"
                    | "gerieben"
                    | "geschnitten"
            )
        })
        .map(|w| match w {
            "ei" => "eier",
            "tomaten" => "tomate",
            "zwiebeln" => "zwiebel",
            "kartoffeln" => "kartoffel",
            "karotten" => "karotte",
            "zitronen" => "zitrone",
            "champignon" => "champignons",
            "paprikas" => "paprika",
            "äpfel" => "apfel",
            "knoblauchzehen" | "knoblauchzehe" => "knoblauch",
            other => other,
        })
        .collect::<Vec<_>>()
        .join(" ")
}

fn label(name: &str) -> String {
    let mut chars = name.chars();
    match chars.next() {
        Some(first) => first.to_uppercase().chain(chars).collect(),
        None => String::new(),
    }
}

fn names(text: &str) -> impl Iterator<Item = String> + '_ {
    text.split(['\n', ',', ';'])
        .flat_map(|s| s.split(" und "))
        .map(key)
        .filter(|name| !name.is_empty())
}

pub fn ingredients<'a>(recipes: impl Iterator<Item = &'a str>) -> Vec<String> {
    let mut names: Vec<_> = recipes
        .flat_map(names)
        .collect::<HashSet<_>>()
        .into_iter()
        .collect();
    names.sort_unstable();
    names.iter().map(|name| label(name)).collect()
}

pub fn suggest<'a, T>(
    recipes: impl Iterator<Item = (&'a str, T)>,
    items: &[String],
) -> (Vec<Match<T>>, Vec<String>) {
    let pantry: HashSet<_> = items
        .iter()
        .map(|s| key(&s.to_lowercase()))
        .filter(|s| !s.is_empty())
        .collect();
    let mut results = Vec::new();
    let mut frequency = HashMap::new();
    for (text, recipe) in recipes {
        let mut seen = HashSet::new();
        let mut missing = Vec::new();
        for name in names(text) {
            if !seen.insert(name.clone()) {
                continue;
            }
            if !pantry.contains(&name) {
                *frequency.entry(name.clone()).or_insert(0usize) += 1;
                if !pantry.is_empty() {
                    missing.push(label(&name));
                }
            }
        }
        if !pantry.is_empty() && missing.len() < seen.len() {
            results.push(Match {
                recipe,
                total: seen.len(),
                missing,
            });
        }
    }
    // Compare missing fractions without rounding. Stable ties preserve collection order.
    results.sort_by(|a, b| {
        (a.missing.len() * b.total)
            .cmp(&(b.missing.len() * a.total))
            .then(a.missing.len().cmp(&b.missing.len()))
    });
    let mut ideas: Vec<_> = frequency.into_iter().collect();
    ideas.sort_unstable_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    (
        results,
        ideas
            .into_iter()
            .take(6)
            .map(|(name, _)| label(&name))
            .collect(),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn ingredient_catalog() {
        assert_eq!(
            ingredients(["2 eier\n1,5 kg mehl", "1 ei\nsalz, pfeffer"].into_iter()),
            ["Eier", "Mehl", "Pfeffer", "Salz"]
        );
    }
    #[test]
    fn sample_collection_matches_pantry() {
        let samples: Vec<serde_json::Value> =
            serde_json::from_str(include_str!("samples.json")).unwrap();
        let ingredients: Vec<_> = samples
            .iter()
            .map(|s| s["ingredients"].as_str().unwrap().to_lowercase())
            .collect();
        let pantry = [
            "Spaghetti",
            "Zitrone",
            "Parmesan",
            "Butter",
            "Salz",
            "Pfeffer",
        ]
        .map(String::from);
        let (rows, _) = suggest(ingredients.iter().map(String::as_str).zip(1..), &pantry);
        assert_eq!(
            rows.iter().map(|row| row.recipe).collect::<Vec<_>>(),
            [1, 4, 2, 5]
        );
        assert_eq!(rows[0].total, 6);
        assert!(rows[0].missing.is_empty());
    }
    #[test]
    fn ranks_and_explains() {
        let recipes = [
            ("1 el olivenöl\n2 eier\nmilch", 1),
            ("2 eier\nsalz, pfeffer", 2),
            ("1 ei\nsalz\nsalz", 3),
            ("eis\nweizenmehl", 4),
        ];
        let (rows, ideas) = suggest(
            recipes.into_iter(),
            &["Ei".into(), "Salz".into(), "Öl".into()],
        );
        assert_eq!(rows.iter().map(|r| r.recipe).collect::<Vec<_>>(), [3, 2, 1]);
        assert_eq!(rows[0].total, 2);
        assert!(rows[0].missing.is_empty());
        assert_eq!(rows[1].missing, ["Pfeffer"]);
        assert_eq!(rows[2].missing, ["Olivenöl", "Milch"]);
        assert!(!ideas.contains(&"Eier".into()));
    }

    #[test]
    fn ideas_and_sample_ingredients() {
        let recipes = [
            ("400 g gehackte tomaten\n1 bio-zitrone", 1),
            ("tomate\n150 g gegarter, ausgedrückter spinat", 2),
        ];
        let (rows, ideas) = suggest(recipes.into_iter(), &[]);
        assert!(rows.is_empty());
        assert_eq!(ideas, ["Tomate", "Spinat", "Zitrone"]);
        let (rows, _) = suggest(recipes.into_iter(), &["Tomaten".into(), "Spinat".into()]);
        assert_eq!(rows[0].recipe, 2);
        assert!(rows[0].missing.is_empty());
    }
}

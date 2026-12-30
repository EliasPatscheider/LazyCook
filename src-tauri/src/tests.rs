use super::recipes::{Request, Store};
use rusqlite::Connection;
use serde_json::{Value, json};

fn send(store: &mut Store, data: Value) -> Result<Value, String> {
    let req: Request = serde_json::from_value(data).unwrap();
    store.handle(req)
}

fn init(db: Connection, legacy: Option<String>) -> Store {
    let mut store = Store::new(db);
    store.handle(Request::Init { legacy }).unwrap();
    store
}

fn list(store: &mut Store, query: &str, favorites: bool) -> Value {
    send(
        store,
        json!({"op":"list","filter":{"query":query,"favorites":favorites},"limit":40}),
    )
    .unwrap()
}

fn pick(store: &mut Store, query: &str, previous: Option<i64>) -> Value {
    send(
        store,
        json!({"op":"pick","filter":{"query":query,"favorites":false},"previous":previous}),
    )
    .unwrap()
}

fn item(id: i64) -> Value {
    json!({"id":id,"name":" Brot ","minutes":15,"ingredients":"Öl","steps":"Backen","favorite":true,"cuisine":"Südtirol"})
}

#[test]
fn search_and_compact_list() {
    let mut s = init(Connection::open_in_memory().unwrap(), None);
    let all = list(&mut s, "", false);
    assert_eq!(all["total"], 5);
    assert_eq!(all["favorites"], 2);
    assert_eq!(all["rows"][0]["id"], 1);
    for key in ["ingredients", "steps", "search"] {
        assert!(all["rows"][0].get(key).is_none());
    }
    assert_eq!(list(&mut s, "  SÜDTIROL ", false)["count"], 1);
    assert_eq!(list(&mut s, "italien", true)["count"], 1);
    assert_eq!(list(&mut s, "Champignons", false)["rows"][0]["id"], 4);
    assert_eq!(list(&mut s, "Champignons", true)["count"], 0);
}

#[test]
fn picks_match_and_exclude_previous_only_if_possible() {
    let mut s = init(Connection::open_in_memory().unwrap(), None);
    assert!(pick(&mut s, "xyz", None).is_null());
    assert_eq!(pick(&mut s, "Spinat", Some(2))["id"], 2);
    assert_eq!(pick(&mut s, "italien", Some(1))["id"], 4);
    assert_eq!(pick(&mut s, "italien", Some(4))["id"], 1);
    let r = send(
        &mut s,
        json!({"op":"pick","filter":{"query":"italien","favorites":true}}),
    )
    .unwrap();
    assert_eq!(r["id"], 1);
}

#[test]
fn migration_rolls_back_and_allows_retry() {
    let mut s = Store::new(Connection::open_in_memory().unwrap());
    for raw in [
        "{".to_string(),
        json!([item(7), item(7)]).to_string(),
        json!([item(2), {}]).to_string(),
    ] {
        assert!(s.handle(Request::Init { legacy: Some(raw) }).is_err());
        assert_eq!(s.handle(Request::Status).unwrap(), 0);
    }
    s.handle(Request::Init {
        legacy: Some(json!([item(50), item(9)]).to_string()),
    })
    .unwrap();
    assert_eq!(list(&mut s, "öl", true)["rows"][0]["id"], 50);
    assert_eq!(list(&mut s, "", false)["total"], 2);
}

#[test]
fn changes_survive_reopening_and_empty_stays_empty() {
    let path = std::env::temp_dir().join(format!("lazycook-{}.sqlite3", fastrand::u128(..)));
    std::fs::File::create_new(&path).unwrap();
    let open = || Connection::open(&path).unwrap();
    let mut s = init(open(), Some("[]".into()));
    assert!(pick(&mut s, "", None).is_null());
    send(&mut s, json!({"op":"save","fields":item(99)})).unwrap();
    let id = list(&mut s, "brot", false)["rows"][0]["id"]
        .as_i64()
        .unwrap();
    send(&mut s, json!({"op":"favorite","id":id,"favorite":true})).unwrap();
    let mut fields = item(99);
    fields["name"] = json!("Semmel");
    send(&mut s, json!({"op":"save","id":id,"fields":fields})).unwrap();
    assert_eq!(list(&mut s, "Brot", false)["count"], 0);
    drop(s);
    let mut s = init(open(), Some("broken old data".into()));
    assert_eq!(list(&mut s, "semmel", true)["count"], 1);
    assert_eq!(
        send(&mut s, json!({"op":"detail","id":id})).unwrap()["steps"],
        "Backen"
    );
    send(&mut s, json!({"op":"delete","id":id})).unwrap();
    assert!(send(&mut s, json!({"op":"delete","id":id})).is_err());
    drop(s);
    assert_eq!(list(&mut init(open(), None), "", false)["total"], 0);
    std::fs::remove_file(path).unwrap();
}

#[test]
fn validation_and_sql_failure_leave_index_unchanged() {
    let db = Connection::open_in_memory().unwrap();
    let mut s = init(db, None);
    for (key, value) in [
        ("steps", json!(" ")),
        ("minutes", json!(0)),
        ("name", json!("x".repeat(101))),
    ] {
        let mut fields = item(0);
        fields[key] = value;
        assert!(send(&mut s, json!({"op":"save","fields":fields})).is_err());
    }
    assert_eq!(list(&mut s, "", false)["total"], 5);
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(include_str!("../migrations/001_recipes.sql"))
        .unwrap();
    db.execute_batch("PRAGMA query_only=ON").unwrap();
    let mut s = init(db, None);
    assert!(send(&mut s, json!({"op":"save","fields":item(1)})).is_err());
    assert_eq!(list(&mut s, "", false)["total"], 0);
}

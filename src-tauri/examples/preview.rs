// Only built for Vite and Playwright. Each browser session gets a private in-memory store.
#[path = "../src/recipes.rs"]
mod recipes;
use recipes::{Request, Store};
use std::io::{self, BufRead};

fn main() {
    let mut db = Store::new(rusqlite::Connection::open_in_memory().unwrap());
    for line in io::stdin().lock().lines().map_while(Result::ok) {
        let result = serde_json::from_str::<Request>(&line)
            .map_err(|e| e.to_string())
            .and_then(|req| db.handle(req));
        println!("{}", serde_json::to_string(&result).unwrap());
    }
}

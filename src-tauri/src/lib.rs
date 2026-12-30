mod recipes;
#[cfg(test)]
mod tests;

use recipes::{Request, Store};
use std::sync::{Arc, Mutex};
use tauri::Manager;

type Database = Arc<Mutex<Store>>;

#[tauri::command]
async fn recipes(
    state: tauri::State<'_, Database>,
    request: Request,
) -> Result<serde_json::Value, String> {
    let db = Arc::clone(state.inner());
    tauri::async_runtime::spawn_blocking(move || {
        db.lock()
            .map_err(|_| "Datenbank nicht verfügbar.")?
            .handle(request)
    })
    .await
    .map_err(|_| "Datenbank nicht verfügbar.")?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_local_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            // A dev server uses a different WebView origin and cannot see the installed app's v1 data.
            let file = if tauri::is_dev() {
                "development.sqlite3"
            } else {
                "recipes.sqlite3"
            };
            let db = rusqlite::Connection::open(dir.join(file))?;
            app.manage(Arc::new(Mutex::new(Store::new(db))));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![recipes])
        .run(tauri::generate_context!())
        .expect("failed to run LazyCook");
}

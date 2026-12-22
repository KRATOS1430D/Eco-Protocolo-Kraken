#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::BTreeMap;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

use tauri::{Manager, State};

/// Espejo en memoria de save.json para escrituras atomicas.
struct SaveStore(Mutex<BTreeMap<String, String>>);

fn save_file(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("save.json"))
}

fn read_store(app: &tauri::AppHandle) -> BTreeMap<String, String> {
    let Ok(path) = save_file(app) else {
        return BTreeMap::new();
    };
    let text = fs::read_to_string(path).unwrap_or_default();
    // Tolerar un BOM UTF-8 inicial (editores de Windows lo anaden).
    serde_json::from_str(text.trim_start_matches('\u{feff}')).unwrap_or_default()
}

fn write_store(app: &tauri::AppHandle, store: &BTreeMap<String, String>) -> Result<(), String> {
    let path = save_file(app)?;
    let tmp = path.with_extension("json.tmp");
    let text = serde_json::to_string_pretty(store).map_err(|e| e.to_string())?;
    fs::write(&tmp, text).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn save_read_all(app: tauri::AppHandle) -> BTreeMap<String, String> {
    read_store(&app)
}

#[tauri::command]
fn save_write(
    app: tauri::AppHandle,
    store: State<'_, SaveStore>,
    key: String,
    value: String,
) -> Result<(), String> {
    let mut map = store.0.lock().map_err(|e| e.to_string())?;
    map.insert(key, value);
    write_store(&app, &map)
}

#[tauri::command]
fn save_remove(
    app: tauri::AppHandle,
    store: State<'_, SaveStore>,
    key: String,
) -> Result<(), String> {
    let mut map = store.0.lock().map_err(|e| e.to_string())?;
    map.remove(&key);
    write_store(&app, &map)
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let store = read_store(app.handle());
            app.manage(SaveStore(Mutex::new(store)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![save_read_all, save_write, save_remove])
        .run(tauri::generate_context!())
        .expect("error al ejecutar ECO - Protocolo Kraken");
}

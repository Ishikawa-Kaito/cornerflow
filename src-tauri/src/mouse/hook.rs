use std::sync::mpsc::{self, Receiver};

use rdev::{listen, EventType};

pub fn start_mouse_hook() -> Receiver<(f64, f64)> {
    let (tx, rx) = mpsc::sync_channel::<(f64, f64)>(256);

    std::thread::spawn(move || {
        let callback = move |event: rdev::Event| {
            if let EventType::MouseMove { x, y } = event.event_type {
                let _ = tx.try_send((x, y)); // 不能阻塞系统钩子线程
            }
        };

        if let Err(e) = listen(callback) {
            eprintln!("rdev listen error: {:?}", e);
        }
    });

    rx
}

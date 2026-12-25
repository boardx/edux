// macOS shell. Launch only our own loopback service and use a persistent WebKit data store.
import AppKit
import WebKit

private let checking = CommandLine.arguments.contains("--verify-local")

final class Client: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private let origin = "http://127.0.0.1:24187"
    private let service = Process()
    private var window: NSWindow!
    private var web: WKWebView!
    private var quitting = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Quit Education X", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        menu.addItem(withTitle: "Education X", action: nil, keyEquivalent: "").submenu = appMenu
        let edit = NSMenu(title: "Edit")
        for (title, action, key) in [("Undo", "undo:", "z"), ("Redo", "redo:", "Z"), ("Cut", "cut:", "x"),
                                     ("Copy", "copy:", "c"), ("Paste", "paste:", "v"), ("Select All", "selectAll:", "a")] {
            edit.addItem(withTitle: title, action: Selector(action), keyEquivalent: key)
        }
        menu.addItem(withTitle: "Edit", action: nil, keyEquivalent: "").submenu = edit
        NSApp.mainMenu = menu
        let frame = NSScreen.main?.visibleFrame ?? NSRect(x:0, y:0, width:1280, height:840)
        let bounds = NSRect(x:0, y:0, width:min(1360, frame.width * 0.9), height:min(940, frame.height * 0.9))
        window = NSWindow(contentRect: bounds, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width: 420, height: 480)
        window.title = "Education X"
        let config = WKWebViewConfiguration()
        if checking { config.websiteDataStore = .nonPersistent() }
        web = WKWebView(frame: bounds, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        window.contentView = web
        window.center()
        if checking {
            DispatchQueue.main.asyncAfter(deadline:.now() + 25) { self.fail() }
        } else {
            window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
        }
        start()
    }

    private func fail() {
        guard !quitting else { return }
        quitting = true
        if checking {
            if service.isRunning { service.terminate() }
            fputs("WebKit check failed.\n", stderr)
            exit(1)
        }
        let alert = NSAlert()
        alert.messageText = "Education X could not run · 本机服务未启动"
        alert.informativeText = "Check the app files and local port 24187. 请检查安装文件及本机端口 24187。"
        alert.runModal()
        NSApp.terminate(nil)
    }

    private func start() {
        guard let root = Bundle.main.resourceURL else { return fail() }
        let out = Pipe()
        service.executableURL = Bundle.main.executableURL?.deletingLastPathComponent().appendingPathComponent("node")
        service.arguments = [root.appendingPathComponent("edux/offline/server.mjs").path, "--port", "24187"]
        service.environment = ["PATH": "/usr/bin:/bin"]
        service.standardOutput = out
        service.terminationHandler = { [weak self] _ in
            DispatchQueue.main.async { self?.fail() }
        }
        do { try service.run() } catch { fail(); return }
        // Never navigate to a pre-existing listener. Wait for the child to confirm it bound this port.
        DispatchQueue.global().async { [weak self] in
            let buffer = out.fileHandleForReading.availableData
            let ready = String(decoding:buffer, as:UTF8.self).trimmingCharacters(in:.whitespacesAndNewlines)
            DispatchQueue.main.async {
                guard let client = self, !client.quitting else { return }
                guard ready == client.origin, let url = URL(string: ready) else { return client.fail() }
                let initial = checking ? URL(string:ready + "/?lang=zh#learn-1")! : url
                client.web.load(URLRequest(url:initial))
            }
        }
    }

    // Smoke test the signed bundle with an ephemeral data store and no visible window.
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard checking else { return }
        webView.callAsyncJavaScript("""
            for (let attempt = 0; attempt < 100 && !document.querySelector('.coach'); attempt++)
              await new Promise(resolve => setTimeout(resolve, 100))
            if (!document.querySelector('meta[name=edux-offline]') || !document.querySelector('.coach select')) return false
            const status = await (await fetch('/api/local-models')).json()
            const invalid = await fetch('/api/local-coach', {method:'POST', headers:{'Content-Type':'application/json'}, body:'{}'})
            return status.offline && status.models.length === 8 && invalid.status === 400
        """, arguments: [:], in: nil, in: .page) { result in
            guard case .success(let value) = result, value as? Bool == true else {
                fputs("WebKit did not load the course or local APIs.\n", stderr)
                return self.fail()
            }
            print("WebKit OK · local studio, model list and same-origin POST")
            self.quitting = true
            NSApp.terminate(nil)
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) {
        quitting = true
        if service.isRunning { service.terminate() }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        let local = url.absoluteString.hasPrefix(origin + "/")
        if (local || url.absoluteString.hasPrefix("blob:" + origin + "/")) && action.shouldPerformDownload {
            return decisionHandler(.download)
        }
        if local { return decisionHandler(.allow) }
        if action.navigationType == .linkActivated && url.scheme == "https" {
            let prompt = NSAlert()
            prompt.messageText = "Open external link? · 在浏览器打开外部链接？"
            prompt.informativeText = url.absoluteString
            prompt.addButton(withTitle: "Cancel · 取消")
            prompt.addButton(withTitle: "Open · 打开")
            if prompt.runModal() == .alertSecondButtonReturn { NSWorkspace.shared.open(url) }
        }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(response.canShowMIMEType ? .allow : .download)
    }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
                  completionHandler: @escaping (URL?) -> Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = (suggestedFilename as NSString).lastPathComponent
        panel.beginSheetModal(for:window) { result in
            guard result == .OK, let url = panel.url else { return completionHandler(nil) }
            if FileManager.default.fileExists(atPath:url.path) {
                let alert = NSAlert()
                alert.messageText = "Choose a new file name. 请使用新文件名。"
                alert.runModal()
                return completionHandler(nil)
            }
            completionHandler(url)
        }
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = false
        panel.beginSheetModal(for:window) { result in completionHandler(result == .OK ? panel.urls : nil) }
    }
}

let app = NSApplication.shared
let delegate = Client()
app.setActivationPolicy(checking ? .prohibited : .regular)
app.delegate = delegate
app.run()

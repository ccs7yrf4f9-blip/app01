import UIKit
import WebKit

/// 앱 안의 web 폴더를 app-web://local/... 주소로 보여 줘요
/// (file:// 로는 ES 모듈(three.js)이 막히기 때문 — 안드로이드의 WebViewAssetLoader 와 같은 역할)
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "app-web"
    private let root = Bundle.main.bundleURL.appendingPathComponent("web", isDirectory: true)

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.hasPrefix("/") { path.removeFirst() }
        if path.isEmpty { path = "pet.html" }
        let file = root.appendingPathComponent(path)
        guard file.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path),
              let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let headers = [
            "Content-Type": Self.mime(file.pathExtension),
            "Content-Length": "\(data.count)",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-cache",
        ]
        let resp = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(resp)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    static func mime(_ ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "svg": return "image/svg+xml"
        case "mp3": return "audio/mpeg"
        case "wav": return "audio/wav"
        default: return "application/octet-stream"
        }
    }
}

/// 메시지 핸들러가 화면을 붙잡아 두지 않게 (메모리 누수 방지)
final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ t: WKScriptMessageHandler) { target = t }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        target?.userContentController(c, didReceive: m)
    }
}

enum Web {
    static func url(_ page: String) -> URL { URL(string: "\(BundleSchemeHandler.scheme)://local/\(page)")! }

    /// 공통 CSS: 길게 눌러도 글자 선택 · 확대 메뉴가 뜨지 않게
    static let baseCSS = "*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}input,textarea{-webkit-user-select:text;user-select:text}"

    static func make(handlerName: String, handler: WKScriptMessageHandler, bridgeJS: String, css: String) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(BundleSchemeHandler(), forURLScheme: BundleSchemeHandler.scheme)
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        let uc = cfg.userContentController
        uc.add(WeakHandler(handler), name: handlerName)
        uc.addUserScript(WKUserScript(source: bridgeJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let style = "(function(){var s=document.createElement('style');s.textContent=\(jsString(baseCSS + css));document.head.appendChild(s);})();"
        uc.addUserScript(WKUserScript(source: style, injectionTime: .atDocumentEnd, forMainFrameOnly: true))

        let w = WKWebView(frame: .zero, configuration: cfg)
        w.isOpaque = false
        w.backgroundColor = .clear
        w.scrollView.backgroundColor = .clear
        w.scrollView.isScrollEnabled = false
        w.scrollView.bounces = false
        w.scrollView.contentInsetAdjustmentBehavior = .never
        w.allowsLinkPreview = false
        #if DEBUG
        if #available(iOS 16.4, *) { w.isInspectable = true }   // Mac Safari 개발자 메뉴로 확인 가능
        #endif
        return w
    }

    /// Swift 문자열 → 안전한 JS 문자열 리터럴
    static func jsString(_ s: String) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: [s]),
              var j = String(data: d, encoding: .utf8) else { return "\"\"" }
        j.removeFirst(); j.removeLast()
        return j
    }

    static func json(_ o: Any) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: o),
              let j = String(data: d, encoding: .utf8) else { return "{}" }
        return j
    }
}

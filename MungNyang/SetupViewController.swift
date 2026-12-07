import UIKit
import WebKit

/// 꾸미기 · 설정 화면 (setup.html) + 맨 아래 배너 광고
/// 광고는 이 화면에만 나와요 (펫이 노는 화면에는 광고 없음)
final class SetupViewController: UIViewController, WKScriptMessageHandler, UIAdaptivePresentationControllerDelegate {
    var onClose: (() -> Void)?
    private var web: WKWebView!
    private let adBox = UIView()
    private var adHeight: NSLayoutConstraint!
    private var closed = false

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 1.0, green: 0.965, blue: 0.918, alpha: 1)
        presentationController?.delegate = self

        // 안드로이드 SetupBridge 와 같은 함수들 (getState · isRunning 은 바로 값을 돌려줘야 해서 미리 넣어 둬요)
        let running = Shared.started ? "true" : "false"
        let bridge = """
        (function(){
          var st = \(Web.jsString(Shared.stateJSON));
          var h = window.webkit.messageHandlers.setup;
          var post = function(fn, args){ try { h.postMessage({fn: fn, args: args || []}); } catch(e){} };
          window.SetupBridge = {
            getState: function(){ return st; },
            save: function(j){ st = j; post('save', [j]); },
            getPerms: function(){ return '{}'; },
            request: function(){},
            start: function(){ post('start'); },
            stop: function(){},
            isRunning: function(){ return \(running); },
            close: function(){ post('close'); },
            setLang: function(c){ post('setLang', [c]); }
          };
        })();
        """
        // iOS 에는 '다른 앱 위에 표시' 권한이 없어요 → 권한 카드 숨김. 이미 시작했으면 켜기/끄기 버튼도 숨김.
        let css = "#perms{display:none!important}" + (Shared.started ? "#go{display:none!important}" : "")
        web = Web.make(handlerName: "setup", handler: self, bridgeJS: bridge, css: css)
        web.translatesAutoresizingMaskIntoConstraints = false
        adBox.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        view.addSubview(adBox)

        adHeight = adBox.heightAnchor.constraint(equalToConstant: 0)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.bottomAnchor.constraint(equalTo: adBox.topAnchor),
            adBox.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            adBox.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            adBox.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            adHeight,
        ])
        web.load(URLRequest(url: Web.url("setup.html")))
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if adHeight.constant == 0 {
            let h = Ads.attachBanner(to: adBox, root: self, width: view.bounds.width)
            adHeight.constant = h
        }
    }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let fn = body["fn"] as? String else { return }
        let args = body["args"] as? [Any] ?? []
        switch fn {
        case "save":
            if let j = args.first as? String { Shared.saveFromSetup(j) }
        case "setLang":
            if let code = args.first as? String { Shared.update { $0["lang"] = code } }
        case "start":
            Shared.started = true
            close()
        case "close":
            close()
        default:
            break
        }
    }

    private func close() {
        guard !closed else { return }
        closed = true
        dismiss(animated: true) { [onClose] in onClose?() }
    }

    // 아래로 쓸어내려 닫았을 때
    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        guard !closed else { return }
        closed = true
        if !Shared.started { Shared.started = true }
        onClose?()
    }
}

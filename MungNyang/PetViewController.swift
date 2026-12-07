import UIKit
import WebKit
import WidgetKit
import SwiftUI

/// 메인 화면: 아늑한 방 위에서 펫이 돌아다녀요.
/// 안드로이드의 '다른 앱 위 작은 창'처럼 190pt 웹 창이 펫을 따라 움직이고,
/// 펫을 두 번 톡톡 → 화면 전체 놀이 모드(메뉴 · 게임 · 공부놀이).
final class PetViewController: UIViewController, WKScriptMessageHandler {
    private let room = RoomView()
    private var web: WKWebView!
    private let compactSize: CGFloat = 190            // 안드로이드 COMPACT_DP 와 같아요
    private var full = false
    private var winPos = CGPoint(x: 80, y: 300)       // 놀이 영역(안전 영역) 기준 작은 창 위치
    private var pageReady = false
    private var lastArea: CGSize = .zero
    private var ticker: Timer?
    private var shownFirstSetup = false
    private var pendingMood: (kind: String, text: String)?   // 펫 화면이 준비되면 말하게 할 것

    // 안드로이드 AndroidBridge 와 같은 이름 · 같은 함수 → pet.js 를 고치지 않고 그대로 써요
    // (speak 는 넣지 않아요: 없으면 pet.js 가 브라우저 음성(speechSynthesis)을 써요)
    private static let bridgeJS = """
    (function(){
      var h = window.webkit.messageHandlers.pet;
      var post = function(fn, args){ try { h.postMessage({fn: fn, args: args || []}); } catch(e){} };
      var b = {};
      ['ready','moveWindow','setPlayMode','setRest','moveHit','setSound','quit','openSetup','setLang','vibrate']
        .forEach(function(f){ b[f] = function(){ post(f, Array.prototype.slice.call(arguments)); }; });
      window.AndroidBridge = b;
    })();
    """
    // iOS 앱은 스스로 종료하지 않아요(애플 규정) → ⏻ 종료 버튼은 숨겨요
    private static let petCSS = "#quitApp{display:none!important}html,body{background:transparent!important}"

    override func loadView() { view = room }

    override func viewDidLoad() {
        super.viewDidLoad()
        web = Web.make(handlerName: "pet", handler: self, bridgeJS: Self.bridgeJS, css: Self.petCSS)
        view.addSubview(web)
        room.settingsButton.addTarget(self, action: #selector(openSetup), for: .touchUpInside)
        room.growthButton.addTarget(self, action: #selector(openGrowth), for: .touchUpInside)
        room.refreshTexts()
        web.load(URLRequest(url: Web.url("pet.html")))

        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(willResign), name: UIApplication.willResignActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(didBecomeActive), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if !Shared.started && !shownFirstSetup { shownFirstSetup = true; openSetup() }
        else if Shared.started { Ads.requestTrackingThenStart() }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        layoutWeb()
        let a = playArea.size
        if pageReady && a != lastArea { lastArea = a; js("Pet.setScreen(\(Int(a.width)),\(Int(a.height)))") }
    }

    override var prefersHomeIndicatorAutoHidden: Bool { full }

    /// 펫이 놀 수 있는 영역 (노치 · 홈 막대 안쪽)
    private var playArea: CGRect { view.bounds.inset(by: view.safeAreaInsets) }

    private func layoutWeb() {
        CATransaction.begin(); CATransaction.setDisableActions(true)
        if full {
            web.frame = playArea
        } else {
            let a = playArea
            web.frame = CGRect(x: a.minX + winPos.x, y: a.minY + winPos.y, width: compactSize, height: compactSize)
        }
        CATransaction.commit()
    }

    // MARK: JS → 앱

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let fn = body["fn"] as? String else { return }
        let args = body["args"] as? [Any] ?? []
        func num(_ i: Int) -> CGFloat { CGFloat((args.count > i ? args[i] as? NSNumber : nil)?.doubleValue ?? 0) }
        func flag(_ i: Int) -> Bool { (args.count > i ? args[i] as? NSNumber : nil)?.boolValue ?? false }

        switch fn {
        case "ready":
            pageReady = true
            sendInit()
        case "moveWindow":
            guard !full else { return }
            winPos = CGPoint(x: num(0), y: num(1))
            layoutWeb()
        case "setPlayMode":
            setFull(flag(0))
        case "setSound":
            Shared.sound = flag(0)
        case "setLang":
            if let code = args.first as? String { Shared.update { $0["lang"] = code }; room.refreshTexts() }
        case "openSetup":
            openSetup()
        case "vibrate":
            UIImpactFeedbackGenerator(style: num(0) > 60 ? .medium : .light).impactOccurred()
        default:
            break   // setRest · moveHit · quit: 안드로이드 전용(다른 앱 위) 기능
        }
    }

    private func js(_ code: String) {
        guard pageReady else { return }
        web.evaluateJavaScript("try{\(code)}catch(e){}", completionHandler: nil)
    }

    private func sendInit() {
        var cfg = Shared.state
        cfg["breed"] = Shared.breed
        cfg["name"] = Shared.name
        let base = (cfg["size"] as? NSNumber)?.doubleValue ?? 1.0
        cfg["size"] = base * Growth.stage.size          // 성장 단계만큼 커져요
        cfg["sound"] = Shared.sound
        cfg["lang"] = L10n.lang
        let a = playArea.size
        lastArea = a
        cfg["screenW"] = Double(a.width)
        cfg["screenH"] = Double(a.height)
        cfg["mode"] = full ? "full" : "compact"
        js("Pet.init(\(Web.json(cfg)))")
        pushContext()
        // 인사말이 끝난 뒤 성장 소식을 말해요
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak self] in self?.flushMood() }
    }

    // MARK: 성장 · 스크린 타임 소식

    /// 앱을 열 때마다: 지난 날 정산 · 집중 완료 · 알람 보너스 → 펫이 기뻐하거나 시무룩해요
    private func runDailyChecks() {
        let ko = L10n.lang == "ko"
        let before = Growth.stage.index
        var lines: [String] = []
        var kind = "happy"

        let r = Growth.settle()
        if r.days > 0 {
            if r.metGoal == r.days {
                lines.append(ko ? "폰을 잘 참았네! +\(r.gained) XP" : "Great job using your phone less! +\(r.gained) XP")
            } else if r.metGoal > 0 {
                lines.append(ko ? "\(r.days)일 중 \(r.metGoal)일 성공! +\(r.gained) XP" : "\(r.metGoal) of \(r.days) days met! +\(r.gained) XP")
            } else {
                kind = "sad"
                lines.append(ko ? "어제는 폰을 많이 썼네… 오늘은 같이 줄여 보자 🥺" : "Lots of screen time yesterday… let's cut back today 🥺")
            }
        }
        if let gain = ScreenTime.shared.finishFocusIfDone() {
            kind = "happy"
            lines.append(ko ? "푹 잤다! 집중 완료 +\(gain) XP" : "What a nap! Focus done +\(gain) XP")
        }
        if Growth.checkWake() {
            kind = "happy"
            lines.append(ko ? "제때 일어났네! +5 XP ☀️" : "Up on time! +5 XP ☀️")
        }
        if Growth.isFocusing {
            kind = "sleep"
            lines.append(ko ? "쉿… 집중 시간이라 자는 중이에요 💤" : "Shh… sleeping during focus time 💤")
        }
        let stage = Growth.stage
        if stage.index > before {
            kind = "happy"
            lines.append(ko ? "쑥 컸어요! 이제 \(stage.emoji) \(stage.label)!" : "I grew! Now \(stage.emoji) \(stage.label)!")
            js("Pet.setSize(\(((Shared.state["size"] as? NSNumber)?.doubleValue ?? 1.0) * stage.size))")
        }
        if !lines.isEmpty {
            pendingMood = (kind, lines.joined(separator: "\n"))
            flushMood()
            WidgetCenter.shared.reloadAllTimelines()
        }
    }

    private func flushMood() {
        guard pageReady, let m = pendingMood else { return }
        pendingMood = nil
        js("Pet.mood(\(Web.jsString(m.kind)), \(Web.jsString(m.text)))")
    }

    @objc private func openGrowth() {
        guard presentedViewController == nil else { return }
        if full { js("Pet.setMode('compact')") }
        let host = UIHostingController(rootView: GrowthView(onClose: { [weak self] in
            self?.dismiss(animated: true)
            self?.reloadPet()
        }))
        present(host, animated: true)
    }

    /// 30초마다 시간 · 밥 시간을 펫에게 알려줘요 (안드로이드 ContextMonitor 와 같은 내용)
    private func pushContext() {
        let now = Date()
        let c = Calendar.current.dateComponents([.year, .hour, .minute], from: now)
        let h = c.hour ?? 12
        var ctx: [String: Any] = ["app": "other", "musicPlaying": false, "hour": h, "minute": c.minute ?? 0,
                                  "isDay": (6...18).contains(h), "mealNow": false, "mealId": "", "mealName": ""]
        if let m = Shared.currentMeal(at: now) {
            let day = Calendar.current.ordinality(of: .day, in: .year, for: now) ?? 0
            ctx["mealNow"] = true
            ctx["mealId"] = String(format: "%d%03d-%@", c.year ?? 0, day, m.time)
            ctx["mealName"] = L10n.mealName(m.index)
        }
        js("Pet.setContext(\(Web.json(ctx)))")
    }

    private func setFull(_ on: Bool) {
        full = on
        room.setPlaying(on)
        layoutWeb()
        setNeedsUpdateOfHomeIndicatorAutoHidden()
    }

    // MARK: 설정 화면

    @objc private func openSetup() {
        guard presentedViewController == nil else { return }
        if full { js("Pet.setMode('compact')") }
        let vc = SetupViewController()
        vc.onClose = { [weak self] in
            self?.reloadPet()
            if Shared.started { Ads.requestTrackingThenStart() }
        }
        present(vc, animated: true)
    }

    private func reloadPet() {
        pageReady = false
        room.refreshTexts()
        web.reload()
        saveSnapshotSoon()
    }

    // MARK: 앱 들어오고 나갈 때 · 위젯 사진

    @objc private func didBecomeActive() {
        js("Pet.pause(false)")
        pushContext()
        ScreenTime.shared.refresh()
        ScreenTime.shared.startDaily()      // 측정이 멈춰 있었으면 다시 (권한 · 고른 앱이 있을 때만)
        runDailyChecks()
        ticker?.invalidate()
        ticker = Timer.scheduledTimer(withTimeInterval: 30, repeats: true) { [weak self] _ in
            self?.pushContext()
            self?.saveSnapshot(reloadWidget: false)
        }
        saveSnapshotSoon()
    }

    @objc private func willResign() {
        ticker?.invalidate(); ticker = nil
        saveSnapshot(reloadWidget: true)
        js("Pet.pause(true)")
    }

    private func saveSnapshotSoon() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { [weak self] in self?.saveSnapshot(reloadWidget: true) }
    }

    /// 작은 창(190pt)에 보이는 펫 모습을 위젯용 사진으로 저장
    private func saveSnapshot(reloadWidget: Bool) {
        guard pageReady, !full, let url = Shared.snapshotURL else {
            if reloadWidget { WidgetCenter.shared.reloadAllTimelines() }
            return
        }
        let cfg = WKSnapshotConfiguration()
        cfg.afterScreenUpdates = true
        web.takeSnapshot(with: cfg) { image, _ in
            if let data = image?.pngData() { try? data.write(to: url, options: .atomic) }
            if reloadWidget { WidgetCenter.shared.reloadAllTimelines() }
        }
    }
}

/// 펫이 사는 방: 창문 빛 · 마룻바닥 · 안내 문구 · ⚙ 설정 버튼
final class RoomView: UIView {
    let settingsButton = UIButton(type: .system)
    let growthButton = UIButton(type: .system)
    private let hint = UILabel()
    private let gradient = CAGradientLayer()
    private let floor = CAGradientLayer()

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = UIColor(red: 1.0, green: 0.965, blue: 0.918, alpha: 1)
        gradient.colors = [UIColor(red: 1.0, green: 0.94, blue: 0.86, alpha: 1).cgColor,
                           UIColor(red: 1.0, green: 0.976, blue: 0.94, alpha: 1).cgColor]
        layer.addSublayer(gradient)
        floor.colors = [UIColor(red: 0.93, green: 0.80, blue: 0.64, alpha: 1).cgColor,
                        UIColor(red: 0.86, green: 0.70, blue: 0.52, alpha: 1).cgColor]
        layer.addSublayer(floor)

        hint.font = .systemFont(ofSize: 15, weight: .semibold)
        hint.textColor = UIColor(red: 0.42, green: 0.26, blue: 0.15, alpha: 0.75)
        hint.textAlignment = .center
        hint.numberOfLines = 2
        hint.translatesAutoresizingMaskIntoConstraints = false
        addSubview(hint)

        var conf = UIButton.Configuration.filled()
        conf.image = UIImage(systemName: "gearshape.fill")
        conf.baseBackgroundColor = UIColor(red: 0.91, green: 0.54, blue: 0.18, alpha: 1)
        conf.baseForegroundColor = .white
        conf.cornerStyle = .capsule
        settingsButton.configuration = conf
        settingsButton.accessibilityLabel = "설정"
        settingsButton.translatesAutoresizingMaskIntoConstraints = false
        addSubview(settingsButton)

        var gconf = UIButton.Configuration.filled()
        gconf.image = UIImage(systemName: "leaf.fill")
        gconf.baseBackgroundColor = UIColor(red: 0.38, green: 0.66, blue: 0.33, alpha: 1)
        gconf.baseForegroundColor = .white
        gconf.cornerStyle = .capsule
        growthButton.configuration = gconf
        growthButton.accessibilityLabel = "성장"
        growthButton.translatesAutoresizingMaskIntoConstraints = false
        addSubview(growthButton)

        NSLayoutConstraint.activate([
            settingsButton.topAnchor.constraint(equalTo: safeAreaLayoutGuide.topAnchor, constant: 10),
            settingsButton.trailingAnchor.constraint(equalTo: safeAreaLayoutGuide.trailingAnchor, constant: -16),
            settingsButton.widthAnchor.constraint(equalToConstant: 46),
            settingsButton.heightAnchor.constraint(equalToConstant: 46),
            growthButton.topAnchor.constraint(equalTo: settingsButton.bottomAnchor, constant: 10),
            growthButton.trailingAnchor.constraint(equalTo: settingsButton.trailingAnchor),
            growthButton.widthAnchor.constraint(equalToConstant: 46),
            growthButton.heightAnchor.constraint(equalToConstant: 46),
            hint.topAnchor.constraint(equalTo: safeAreaLayoutGuide.topAnchor, constant: 18),
            hint.leadingAnchor.constraint(equalTo: safeAreaLayoutGuide.leadingAnchor, constant: 20),
            hint.trailingAnchor.constraint(equalTo: settingsButton.leadingAnchor, constant: -10),
        ])
    }

    required init?(coder: NSCoder) { fatalError() }

    override func layoutSubviews() {
        super.layoutSubviews()
        gradient.frame = bounds
        let floorTop = bounds.height * 0.72
        floor.frame = CGRect(x: 0, y: floorTop, width: bounds.width, height: bounds.height - floorTop)
    }

    func refreshTexts() {
        hint.text = "\(Shared.emoji) \(Shared.name)\n\(L10n.t("hint"))"
    }

    /// 놀이 모드에서는 안내 · 설정 버튼을 숨겨요 (메뉴는 웹 화면 아래에 있어요)
    func setPlaying(_ on: Bool) {
        UIView.animate(withDuration: 0.2) {
            self.hint.alpha = on ? 0 : 1
            self.settingsButton.alpha = on ? 0 : 1
            self.growthButton.alpha = on ? 0 : 1
        }
        settingsButton.isEnabled = !on
        growthButton.isEnabled = !on
    }
}

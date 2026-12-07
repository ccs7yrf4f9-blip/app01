import Foundation

/// 앱 바깥(방 화면 · 위젯)에 쓰는 글자 15개 언어 (웹 화면 번역은 web/i18n.js)
enum L10n {
    static let codes = ["ko", "en", "ja", "zh", "es", "fr", "de", "pt", "ru", "it", "vi", "th", "id", "ar", "hi"]

    /// 저장된 언어 → 없으면 휴대폰 언어 → 없으면 영어
    static var lang: String {
        if let l = Shared.state["lang"] as? String, codes.contains(l) { return l }
        let sys = Locale.preferredLanguages.first.map { String($0.prefix(2)) } ?? "en"
        return codes.contains(sys) ? sys : "en"
    }

    private static let S: [String: [String]] = [
        "hint": ["두 번 톡톡 치면 같이 놀 수 있어요", "Double-tap it to play together", "ダブルタップで一緒に遊べるよ", "双击就能一起玩", "Toca dos veces para jugar juntos", "Touche deux fois pour jouer ensemble", "Doppeltippen zum Spielen", "Toque duas vezes para brincar", "Нажми дважды, чтобы поиграть", "Tocca due volte per giocare", "Chạm hai lần để chơi cùng", "แตะสองครั้งเพื่อเล่นด้วยกัน", "Ketuk dua kali untuk bermain", "انقر مرتين للعب معًا", "साथ खेलने के लिए दो बार टैप करें"],
        "breakfast": ["아침", "breakfast", "朝ごはん", "早餐", "desayuno", "petit-déjeuner", "Frühstück", "café da manhã", "завтрак", "colazione", "bữa sáng", "มื้อเช้า", "sarapan", "الإفطار", "नाश्ते"],
        "lunch": ["점심", "lunch", "昼ごはん", "午餐", "almuerzo", "déjeuner", "Mittagessen", "almoço", "обед", "pranzo", "bữa trưa", "มื้อกลางวัน", "makan siang", "الغداء", "दोपहर के खाने"],
        "dinner": ["저녁", "dinner", "夜ごはん", "晚餐", "cena", "dîner", "Abendessen", "jantar", "ужин", "cena", "bữa tối", "มื้อเย็น", "makan malam", "العشاء", "रात के खाने"],
        "mealTitle": ["🍚 {meal} 시간이에요!", "🍚 {meal} time!", "🍚 {meal}の時間だよ！", "🍚 {meal}时间到！", "🍚 ¡Hora del {meal}!", "🍚 C’est l’heure du {meal} !", "🍚 Zeit fürs {meal}!", "🍚 Hora do {meal}!", "🍚 {meal}: пора!", "🍚 È ora di {meal}!", "🍚 Đến giờ {meal}!", "🍚 ได้เวลา{meal}!", "🍚 Waktunya {meal}!", "🍚 حان وقت {meal}!", "🍚 {meal} का समय!"],
        "playing": ["{name}(이)가 화면에서 노는 중 🐾", "{name} is playing on your screen 🐾", "{name}が画面で遊んでいます 🐾", "{name}正在屏幕上玩 🐾", "{name} está jugando en tu pantalla 🐾", "{name} joue sur ton écran 🐾", "{name} spielt auf deinem Bildschirm 🐾", "{name} está brincando na tela 🐾", "{name} играет на экране 🐾", "{name} gioca sullo schermo 🐾", "{name} đang chơi trên màn hình 🐾", "{name}กำลังเล่นบนหน้าจอ 🐾", "{name} bermain di layar 🐾", "{name} يلعب على شاشتك 🐾", "{name} स्क्रीन पर खेल रहा है 🐾"],
    ]

    static func t(_ key: String, _ vars: [String: String] = [:], lang: String = L10n.lang) -> String {
        let i = codes.firstIndex(of: lang) ?? 1
        var s = S[key]?[i] ?? S[key]?[1] ?? key
        for (k, v) in vars { s = s.replacingOccurrences(of: "{\(k)}", with: v) }
        return s
    }

    static func mealName(_ index: Int, lang: String = L10n.lang) -> String {
        t(["breakfast", "lunch", "dinner"][min(max(index, 0), 2)], lang: lang)
    }
}

# 멍냥친구 iOS 1.3 — Mac에서 빌드 · App Store 등록하기

## 1.3 에서 새로 생긴 것
| 기능 | 설명 |
|---|---|
| 🌱 **성장** | 방 화면 오른쪽 위 초록 잎 버튼. 하루 목표보다 폰을 덜 쓰면 다음 날 XP. 아기 → 어린이 → 청소년 → 어른 → 전설 단계마다 펫이 커져요. 연속 기록(🔥)이 길수록 XP 더 많이 |
| ⏳ **스크린 타임** | 애플 Screen Time API 로 고른 앱 · 카테고리의 사용 시간을 **30분 단위**로 기록 (애플이 정확한 숫자는 안 줘요). 목표를 넘으면 앱 잠그기(선택) |
| 💤 **집중 모드** | 15분~2시간 동안 고른 앱을 잠가요. 잠긴 앱을 열면 **내 펫이 자는 차단 화면**이 떠요. 끝까지 지키면 XP |
| 🔒 **잠금 화면 라이브 액티비티** | 집중 중에 잠금 화면 · 꺼진 화면(AOD) · 다이내믹 아일랜드에 "몽이 자는 중 + 남은 시간" |
| ⏰ **펫 알람** | iOS 26 이상은 AlarmKit → 무음 모드에서도 울리는 진짜 알람. 그 아래 버전은 일반 알림. 알람 후 30분 안에 앱을 열면 +5 XP |
| 📢 **전체연령 광고** | 아동 대상 설정 해제. 처음에 **추적 허용 팝업(ATT)** → 허용하면 맞춤 광고 |
| 🏷 **번들 ID** | `com.jaegeon.mungnyang` (아래 "번들 ID 바꾸기" 참고) |

펫이 앱을 열 때 반응해요: 목표를 지켰으면 기뻐하고(💕), 많이 썼으면 시무룩(💧), 집중 중이면 자요(💤).

## 준비물
1. **Mac** + **Xcode 26 이상** (2026년부터 App Store 업로드는 iOS 26 SDK 필수)
2. **Apple Developer Program** (연 $99)
3. **실제 아이폰** — 스크린 타임 · 차단 화면 · 알람은 **시뮬레이터에서 안 돼요**

## 1단계: 열기 · 서명
1. `MungNyang.xcodeproj` 더블클릭 (Google 광고 SDK 자동 다운로드 1~2분)
2. TARGETS **4개 모두** → Signing & Capabilities → **Team** 에 내 개발자 계정
   - `MungNyang` (앱) · `PetWidget` (위젯 + 라이브 액티비티) · `ScreenTimeMonitor` · `ShieldConfig`
3. 각 타깃에 아래가 보이면 OK (빨간 오류면 ↻ 또는 + 로 같은 이름 추가)
   - **App Groups**: `group.com.jaegeon.mungnyang` (4개 모두)
   - **Family Controls**: 앱 · ScreenTimeMonitor · ShieldConfig

## 2단계: 아이폰에서 실행 · 확인
1. 아이폰 연결 → ▶
2. 🌱 버튼 → **스크린 타임 연결하기** → Face ID
3. **측정할 앱** → 전체 사용 시간을 재려면 **모든 카테고리** 선택
4. **집중 시작 15분** → 잠금 화면에 펫 카드가 뜨는지, 고른 앱을 열면 펫 차단 화면이 뜨는지 확인
5. **펫 알람** 켜고 1~2분 뒤로 맞춰서 울리는지 확인

## 3단계: ⚠️ Family Controls 배포 권한 신청 (출시 전 필수)
스크린 타임 기능은 개발 중에는 바로 되지만, **App Store 에 올리려면 애플 승인**이 필요해요.
1. https://developer.apple.com/contact/request/family-controls-distribution 에서 신청
2. 앱 번들 ID **와 확장 2개**(`.monitor`, `.shield`) 모두 신청
3. 승인까지 며칠~몇 주 걸릴 수 있어요 → **미리 신청**

## 4단계: 광고 ID
1. AdMob → 앱 추가 → **iOS** → 받은 앱 ID · 배너 ID 를
   Xcode → TARGETS MungNyang → Build Settings → 맨 아래 User-Defined 의 `ADMOB_APP_ID`, `ADMOB_BANNER_ID` 에 입력
2. 유럽 사용자에게도 광고하려면 AdMob → **개인정보 보호 및 메시지** 에서 GDPR 동의 메시지 만들기 (권장)
3. ⚠️ 내 광고를 직접 누르지 마세요

## 5단계: App Store Connect
1. 신규 앱 → 번들 ID `com.jaegeon.mungnyang` · 기본 언어 한국어
2. Xcode → Any iOS Device → **Product → Archive** → Distribute → Upload
3. 입력할 것
   - 스크린샷 (6.9인치 1320×2868)
   - **개인정보처리방침 URL**: 본인 것으로 새로 (스크린 타임 데이터는 기기 밖으로 안 나간다고 적기)
   - **앱 개인정보**: 광고 SDK 때문에 "데이터 수집함" → 기기 ID · 광고 데이터 · 제품 상호작용 · 충돌 데이터 · 대략적 위치 → 용도 "타사 광고" · "분석", **추적에 사용: 예** (ATT 를 쓰니까)
   - **연령 등급**: 4+ · 카테고리: **생산성** 또는 **라이프스타일** 추천
   - 심사 메모: "스크린 타임은 본인 기기(.individual)에서만 쓰고, 사용량 데이터는 기기 밖으로 보내지 않습니다."
4. 심사 제출

## 번들 ID 바꾸기
지금 `com.jaegeon.mungnyang` 이 들어 있어요. 바꾸려면 아래를 모두 같은 규칙으로:
- Xcode 각 타깃의 Bundle Identifier: `새ID`, `새ID.widget`, `새ID.monitor`, `새ID.shield`
- App Group: 엔타이틀먼트 4개(`*/*.entitlements`) + `Shared/Shared.swift` 의 `group` → `group.새ID`
- (`project.yml` 도 같이 바꾸면 `xcodegen` 으로 다시 만들 때 편해요)

## 자주 나는 문제
- `No such module 'GoogleMobileAds'` → File → Packages → Reset Package Caches
- `Provisioning profile doesn't include the Family Controls capability` → 1단계 3번, 각 타깃 Signing & Capabilities 에서 + Capability → Family Controls
- **스크린 타임 숫자가 안 바뀜** → 이벤트가 몇 분 늦게 오기도 해요. 앱을 다시 열면 측정을 다시 걸어요
- iOS 17 기기에서 `Library not loaded: AlarmKit` → Build Settings → Other Linker Flags 에 `-weak_framework AlarmKit` 있는지 확인
- 위젯에 펫 사진 대신 🐶 → 앱을 한 번 열고 홈으로 나가면 저장돼요

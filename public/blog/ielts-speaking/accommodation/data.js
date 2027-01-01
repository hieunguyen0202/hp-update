/**
 * IELTS Speaking Part 1 — Accommodation (Phase 1 static lesson data)
 * Study source: DOL Tự Học (personal learning). Generated for 5-step workflow.
 */
window.IELTS_LESSON = {
  meta: {
    slug: "accommodation",
    title: "Accommodation",
    titleVi: "Chỗ ở",
    part: "Part 1",
    sourceName: "DOL Tự Học",
    sourceUrl:
      "https://tuhoc.dolenglish.vn/blog/accommodation-bai-mau-sample-ielts-speaking-part-1",
    updated: "2027-01-01",
    step1: "examples",
    usAccentUrl: "https://www.youtube.com/watch?v=hssDaafb2wM",
  },

  usAccent: {
    sourceName: "Interactive English — Copy My American Accent",
    sourceUrl: "https://www.youtube.com/watch?v=hssDaafb2wM",
    tipsVi: [
      "Reductions: to /tə/, for /fər/, and /ən/ — không nhấn các từ chức năng này.",
      "Flap T: T giữa 2 nguyên âm nghe như D mềm — better /ˈbedər/, clutter /ˈklʌdər/.",
      "American R: lưỡi kéo về sau, môi hơi tròn — currently, girlfriend, furniture, there.",
      "Stress-timing: nhấn từ nội dung theo nhịp; nuốt nhẹ a / ə, of / əv, to / tə.",
      "Linking: nối phụ âm cuối + nguyên âm đầu — moved‿in, months‿ago, out‿of, in‿a.",
      "Intonation: câu kể xuống ↘; ngắt nhẹ sau Definitely / Unfortunately rồi nhấn ý chính.",
      "Shadowing: nghe mẫu US rồi nói cùng lúc, giữ flap T, linking và nhịp như video.",
    ],
  },

  questions: [
    {
      id: "q1",
      text: "Who do you live with?",
      frameworkId: "FW-WHO",
      lesson: "Part 1 factual → Answer + detail + optional reason",
      skeleton:
        "Answer: I live with… / I'm living with…\nDetail: who they are + short habit\nReason (optional): because…",
      tipVi: "Nêu người ở cùng → 1 chi tiết → lý do ngắn nếu cần.",
      mustUse: ["to be living with somebody", "to keep something clean", "to follow the rules"],
      placeholders: {
        answer: "I'm currently living with…",
        reason: "She's / He's a good housemate because…",
        example: "For example, she always…",
      },
    },
    {
      id: "q2",
      text: "Do you live in a house or a flat?",
      frameworkId: "FW-PREF",
      lesson: "lesson-6-do-you-prefer-x-or-y.md (chọn 1 trong 2)",
      skeleton:
        "Choose: I live in a house / flat.\nReason: because…\nExample: For example… / I don't think I'll be moving…",
      tipVi: "Chọn house hoặc flat → 1 lý do → 1 ví dụ (Lesson 6 Prefer).",
      mustUse: ["spacious", "to move out of somewhere"],
      placeholders: {
        answer: "I'm currently living in a house / flat.",
        reason: "It's not really spacious, but…",
        example: "I don't think I'll be moving out anytime soon.",
      },
    },
    {
      id: "q3",
      text: "Do you plan to live there for a long time?",
      frameworkId: "FW-YN",
      lesson: "lesson-3-do-you-like-x.md (+ lesson-2 reasons)",
      skeleton: "Yes/No (Definitely / Not really)\nReason: because…\nExample: …",
      tipVi: "Yes/No rõ → because / this is because → ví dụ giá nhà / thói quen.",
      mustUse: ["to move into somewhere", "house prices"],
      placeholders: {
        answer: "Definitely. / Not really.",
        reason: "This is because…",
        example: "For example, house prices in Vietnam…",
      },
    },
    {
      id: "q4",
      text: "Where is your home?",
      frameworkId: "FW-WHERE",
      lesson: "Part 1 factual → place + detail + feeling",
      skeleton: "Answer: My home is in…\nDetail: alley / neighbourhood\nFeeling: I think it's…",
      tipVi: "Địa điểm → 1 chi tiết khu vực → cảm nhận ngắn.",
      mustUse: ["narrow alleyway", "neighbourhood"],
      placeholders: {
        answer: "My house is located in…",
        reason: "It is a small neighbourhood, so…",
        example: "I think it's a good environment to live in.",
      },
    },
    {
      id: "q5",
      text: "Are there many rooms in your home?",
      frameworkId: "FW-YN",
      lesson: "lesson-3-do-you-like-x.md",
      skeleton: "Yes/No + number of rooms\nReason: …\nExample: house maintenance…",
      tipVi: "Trả lời số phòng → lý do (đủ dùng / bảo dưỡng).",
      mustUse: ["necessary", "house maintenance"],
      placeholders: {
        answer: "Not really. There are only… rooms.",
        reason: "I don't think having too many rooms is necessary because…",
        example: "It usually means house maintenance is more difficult.",
      },
    },
    {
      id: "q6",
      text: "What is your favourite room?",
      frameworkId: "FW-FAV",
      lesson: "lesson-4 + lesson-5 (favourite + reason)",
      skeleton: "Favourite: the bedroom / living room…\nReason: because it shows…\nExample: I painted… / ornaments…",
      tipVi: "Chọn 1 phòng → lý do cá nhân → 1 chi tiết trang trí.",
      mustUse: ["to show one's personality", "to paint something + color", "ornaments"],
      placeholders: {
        answer: "It has to be the bedroom / living room.",
        reason: "The reason is that it best shows my personality.",
        example: "I painted the walls… and I have…",
      },
    },
    {
      id: "q7",
      text: "What is your home's decoration?",
      frameworkId: "FW-DESCRIBE",
      lesson: "Describe overview → details → why",
      skeleton: "Overview: I keep things simple…\nDetails: living room / bedroom\nWhy: charm / personality / memories",
      tipVi: "Tổng quan phong cách → 1–2 chi tiết → vì sao.",
      mustUse: [
        "to keep something simple",
        "to add (more) charm and personality to something",
        "to hang something on the wall",
      ],
      placeholders: {
        answer: "I like to keep things simple when it comes to decoration.",
        reason: "I use some… to add more charm…",
        example: "In the bedroom, I hang…",
      },
    },
    {
      id: "q8",
      text: "Is there a lot of furniture in your room?",
      frameworkId: "FW-YN",
      lesson: "lesson-3-do-you-like-x.md",
      skeleton: "Yes/No + style\nReason: minimalism / space\nExample: I only have…",
      tipVi: "Yes/No → phong cách → liệt kê ngắn đồ nội thất.",
      mustUse: ["minimalist", "to clutter a place with something", "to save space", "furniture"],
      placeholders: {
        answer: "No, not really. I like the minimalist style.",
        reason: "I try not to clutter my room with a lot of furniture.",
        example: "I only have a bed, a closet and a small lamp.",
      },
    },
    {
      id: "q9",
      text: "What facilities are there near your home?",
      frameworkId: "FW-LIST",
      lesson: "List 2–3 → zoom 1 → example",
      skeleton: "List: park, supermarket…\nZoom: within a km / opposite the street\nGap (optional): there's no shopping mall…",
      tipVi: "Kể 2–3 tiện ích → chi tiết khoảng cách → 1 thiếu sót nếu muốn.",
      mustUse: ["facilities", "to travel a long way to go/get somewhere", "to go on a shopping spree"],
      placeholders: {
        answer: "There are quite a lot of facilities near my place.",
        reason: "To be more specific, there is a park… and a supermarket…",
        example: "Unfortunately, there's no shopping mall, so I have to travel…",
      },
    },
  ],

  vocab: [
    {
      phrase: "to be living with somebody",
      ipa: "/tu bi ˈlɪvɪŋ wɪð ˈsʌmˌbɑdi/",
      pos: "verb",
      meaningVi: "sống chung với ai đó",
      example: "He is living with his wife and kids.",
    },
    {
      phrase: "to move in with somebody",
      ipa: "/tu muv ɪn wɪð ˈsʌmˌbɑdi/",
      pos: "verb",
      meaningVi: "dọn vào sống chung với ai đó",
      example: "She just moved in with her boyfriend earlier this week.",
    },
    {
      phrase: "to keep something clean",
      ipa: "/tu kip ˈsʌmθɪŋ klin/",
      pos: "verb",
      meaningVi: "giữ cho cái gì đó được sạch sẽ",
      example: "I hate wearing white pants since it is so hard to keep it clean.",
    },
    {
      phrase: "to follow the rules",
      ipa: "/tu ˈfɑloʊ ðə rulz/",
      pos: "verb",
      meaningVi: "tuân thủ theo luật lệ",
      example: "Remember to follow the rules and everything will be fine.",
    },
    {
      phrase: "to move out of somewhere",
      ipa: "/tu muv aʊt ʌv ˈsʌmˌwɛr/",
      pos: "verb",
      meaningVi: "dọn ra khỏi một nơi nào đó",
      example: "He moved out of his parents' house when he was 18.",
    },
    {
      phrase: "to move into somewhere",
      ipa: "/tu muv ˈɪntu ˈsʌmˌwɛr/",
      pos: "verb",
      meaningVi: "dọn nhà đến loại nhà ở nào đó",
      example: "We just moved into our new house yesterday.",
    },
    {
      phrase: "to show one's personality",
      ipa: "/tu ʃoʊ wʌnz ˌpɜrsəˈnælɪti/",
      pos: "verb",
      meaningVi: "thể hiện được tính cách của ai đó",
      example: "The color of a room can partly show their personality.",
    },
    {
      phrase: "to paint something + color",
      ipa: "/tu peɪnt ˈsʌmθɪŋ + ˈkʌlər/",
      pos: "verb",
      meaningVi: "sơn một thứ gì đó màu nào đó",
      example: "We decided to paint our room blue.",
    },
    {
      phrase: "to keep something simple",
      ipa: "/tu kip ˈsʌmθɪŋ ˈsɪmpəl/",
      pos: "verb",
      meaningVi: "giữ cho một cái gì đó đơn giản",
      example: "I want to keep my room as simple as possible.",
    },
    {
      phrase: "to add (more) charm and personality to something",
      ipa: "/tu æd mɔr ʧɑrm ænd ˌpɜrsəˈnælɪti tu ˈsʌmθɪŋ/",
      pos: "verb",
      meaningVi: "cho thêm sự duyên dáng và sắc màu cá nhân vào một thứ gì đó",
      example: "These decorations will add more charm and personality to my bedroom.",
    },
    {
      phrase: "to hang something on the wall",
      ipa: "/tu hæŋ ˈsʌmθɪŋ ɑn ðə wɔl/",
      pos: "verb",
      meaningVi: "treo cái gì đó lên tường",
      example: "She hung all of her medals on the wall.",
    },
    {
      phrase: "to clutter a place with something",
      ipa: "/tu ˈklʌtər ə pleɪs wɪð ˈsʌmθɪŋ/",
      pos: "verb",
      meaningVi: "khiến cho một nơi trở nên lộn xộn bằng thứ đồ gì đó",
      example: "He cluttered his working space with documents.",
    },
    {
      phrase: "to save space",
      ipa: "/tu seɪv speɪs/",
      pos: "verb",
      meaningVi: "tiết kiệm không gian",
      example: "The bunk bed helped him to save a lot of space.",
    },
    {
      phrase: "to travel a long way to go/get somewhere",
      ipa: "/tu ˈtrævəl ə lɔŋ weɪ tu goʊ ˈsʌmˌwɛr/",
      pos: "verb",
      meaningVi: "đi một chặng đường dài để đến được đâu đó",
      example: "I have to travel a long way if I need to go to the mall.",
    },
    {
      phrase: "to go on a shopping spree",
      ipa: "/tu goʊ ɑn ə ˈʃɑpɪŋ spri/",
      pos: "verb",
      meaningVi: "đi mua sắm thả ga",
      example: "They went on a shopping spree as soon as they got paid.",
    },
    {
      phrase: "housemate",
      ipa: "/ˈhaʊsmeɪt/",
      pos: "noun",
      meaningVi: "bạn ở cùng nhà",
      example: "She's a really good housemate.",
    },
    {
      phrase: "spacious",
      ipa: "/ˈspeɪʃəs/",
      pos: "adj",
      meaningVi: "rộng rãi",
      example: "It's not a really spacious flat.",
    },
    {
      phrase: "narrow alleyway",
      ipa: "/ˈnæroʊ ˈæliˌweɪ/",
      pos: "noun",
      meaningVi: "con hẻm hẹp",
      example: "My house is located in a small, narrow alleyway.",
    },
    {
      phrase: "neighbourhood",
      ipa: "/ˈneɪbərˌhʊd/",
      pos: "noun",
      meaningVi: "khu phố",
      example: "It is a small neighbourhood so everyone knows each other.",
    },
    {
      phrase: "house maintenance",
      ipa: "/haʊs ˈmeɪntənəns/",
      pos: "noun",
      meaningVi: "bảo dưỡng nhà",
      example: "More rooms usually means house maintenance is harder.",
    },
    {
      phrase: "ornaments",
      ipa: "/ˈɔrnəmənts/",
      pos: "noun",
      meaningVi: "món đồ trang trí",
      example: "I have a lot of ornaments to decorate the room.",
    },
    {
      phrase: "minimalist",
      ipa: "/ˈmɪnɪməlɪst/",
      pos: "adj",
      meaningVi: "phong cách tối giản",
      example: "I quite like the minimalist style.",
    },
    {
      phrase: "furniture",
      ipa: "/ˈfɜrnɪʧər/",
      pos: "noun",
      meaningVi: "nội thất",
      example: "I try not to clutter my room with a lot of furniture.",
    },
    {
      phrase: "facilities",
      ipa: "/fəˈsɪlətiz/",
      pos: "noun",
      meaningVi: "cơ sở vật chất / tiện ích",
      example: "There are quite a lot of facilities near my home.",
    },
  ],

  quizzes: [
    { promptVi: "Anh ấy đang chung sống với vợ và các con", answer: "is living with" },
    { promptVi: "Cô ấy mới dọn vào ở chung với bạn trai hồi đầu tuần này", answer: "moved in with" },
    { promptVi: "Rất khó để giữ cho nó sạch", answer: "keep it clean" },
    { promptVi: "Hãy nhớ tuân thủ đúng luật lệ", answer: "follow the rules" },
    { promptVi: "Anh ta đã dọn ra khỏi nhà bố mẹ khi 18 tuổi", answer: "moved out of" },
    { promptVi: "Chúng tôi vừa dọn vào nhà mới ngày hôm qua", answer: "moved into" },
    { promptVi: "Tôi muốn giữ cho căn phòng đơn giản nhất có thể", answer: "keep my room as simple as possible" },
    { promptVi: "Sơn căn phòng màu xanh", answer: "paint our room blue" },
    { promptVi: "Thể hiện tính cách", answer: "show their personality" },
    { promptVi: "Đi mua sắm thả ga", answer: "went on a shopping spree" },
  ],

  sampleAnswers: [
    {
      qid: "q1",
      plain:
        "I'm currently living with my girlfriend. She moved in with me a few months ago. I have to say that she's a really good housemate - she keeps things clean and always follows the rules in the house.",
      marked:
        "I'm {{s:CUR}}rently {{s:LIV}}ing {{p:with|/wɪð/|ð: lưỡi chạm nhẹ răng trên}} my {{s:GIRL}}friend{{r}} She {{p:moved|/muvd/|past: /d/, đừng đọc /muvt/}} {{s:IN}} {{p:with|/wɪð/|ð}} me a few {{s:MONTHS}} a{{s:GO}}{{f}}\nI have to {{s:SAY}} {{p:that|/ðæt/|ð}} she's a {{s:REA}}lly good {{p:housemate|/ˈhaʊsmeɪt/|nhấn HOUSE}} — she {{s:KEEPS}} {{p:things|/θɪŋz/|/θ/ lưỡi giữa răng + ending /z/}} {{s:CLEAN}} and {{s:AL}}ways {{p:follows|/ˈfɑloʊz/|ending /z/}} {{p:the|/ðə/|ð}} {{p:rules|/rulz/|ending /z/, không nuốt}} in {{p:the|/ðə/|ð}} {{s:HOUSE}}{{f}}",
      tipsVi: [
        "Nhấn: CUR-rently, LIV-ing, GIRL-friend, MONTHS, KEEPS, CLEAN, RULES, HOUSE.",
        "Phát âm: with /ð/, moved /d/, things /θ/ + /z/, follows / rules /z/.",
        "Ngữ điệu: câu kể xuống ↘ ở cuối; lên nhẹ ↗ sau girlfriend vì còn ý tiếp.",
      ],
      markedUs:
        "I'm {{s:CUR}}rently {{s:LIV}}ing {{k:with‿my}} {{p:girlfriend|/ˈɡɝlfrend/|American R: lưỡi kéo sau}}{{r}} She {{k:moved‿in}} {{p:with|/wɪð/|ð}} me {{k:a‿few}} {{s:MONTHS}} {{k:a‿GO}}{{f}}\nI have {{p:to|/tə/|reduction: không nhấn, schwa}} {{s:SAY}} {{p:that|/ðət/|that yếu}} she's {{k:a‿really}} good {{p:housemate|/ˈhaʊsmeɪt/|nhấn HOUSE}} — she {{s:KEEPS}} {{p:things|/θɪŋz/|/θ/ + /z/}} {{s:CLEAN}} {{p:and|/ən/|and → n, bỏ /d/}} {{s:AL}}ways {{p:follows|/ˈfɑloʊz/|ending /z/}} {{p:the|/ðə/|ð}} {{p:rules|/rulz/|American R + /z/}} {{k:in‿the}} {{s:HOUSE}}{{f}}",
      tipsUs: [
        "US: currently /ˈkɜrəntli/, girlfriend /ˈɡɝl/ — American R rõ.",
        "Reductions: to /tə/, and /ən/, a /ə/. Linking: moved‿in, months‿ago, with‿my.",
        "Nhịp: nhấn CUR-rently, GIRL-friend, MONTHS, KEEPS, CLEAN, RULES, HOUSE.",
      ],
    },
    {
      qid: "q2",
      plain:
        "I'm currently living in a house. It's not a really spacious one but enough for me to live comfortably in. I don't think I'll be moving out of this place anytime soon.",
      marked:
        "I'm {{s:CUR}}rently {{s:LIV}}ing in a {{s:HOUSE}}{{f}}\nIt's {{s:NOT}} a {{s:REA}}lly {{p:spacious|/ˈspeɪʃəs/|/ʃ/ như she; nhấn SPEI}} one but e{{s:NOUGH}} for me to live {{p:comfortably|/ˈkʌmftəbli/|nhấn COM; /b/ rõ}} {{s:IN}}{{f}}\nI {{s:DON'T}} {{s:THINK}} I'll be {{s:MOV}}ing {{s:OUT}} of {{p:this|/ðɪs/|ð}} {{s:PLACE}} {{s:A}}nytime {{s:SOON}}{{f}}",
      tipsVi: [
        "Nhấn: HOUSE, NOT, SPEI-cious, NOUGH, MOV-ing OUT, PLACE, SOON.",
        "Phát âm: spacious /ʃ/, comfortably nhấn âm đầu, this /ð/.",
        "Ngữ điệu: mỗi câu kể kết bằng ↘; NOT nhấn rõ vì phủ định.",
      ],
      markedUs:
        "I'm {{s:CUR}}rently {{s:LIV}}ing {{k:in‿a}} {{s:HOUSE}}{{f}}\nIt's {{s:NOT}} {{k:a‿REA}}lly {{p:spacious|/ˈspeɪʃəs/|/ʃ/}} one {{p:but|/bət/|but yếu}} e{{s:NOUGH}} {{p:for|/fər/|for → fur, không nhấn}} me {{p:to|/tə/|schwa}} live {{p:comfortably|/ˈkʌmfərtəbli/|American R}} {{s:IN}}{{f}}\nI {{s:DON'T}} {{s:THINK}} I'll be {{s:MOV}}ing {{k:out‿of}} {{p:this|/ðɪs/|ð}} {{s:PLACE}} {{s:A}}nytime {{s:SOON}}{{f}}",
      tipsUs: [
        "US: comfortably /ˈkʌmfərtəbli/ — R Mỹ ở âm giữa.",
        "Reductions: for /fər/, to /tə/, but /bət/. Linking: in‿a, out‿of.",
        "Stress-timing: HOUSE, NOT, NOUGH, PLACE, SOON; từ chức năng nói nhẹ.",
      ],
    },
    {
      qid: "q3",
      plain:
        "Definitely. It's a great house and I can't see myself moving into a better one anytime soon. This is because house prices in Vietnam are going up too quickly for me to even dream of buying anything better!",
      marked:
        "{{p:Definitely|/ˈdefɪnətli/|nhấn DEF; /t/ nhẹ giữa}}{{f}}\nIt's a {{s:GREAT}} {{s:HOUSE}} and I {{s:CAN'T}} {{s:SEE}} my{{s:SELF}} {{s:MOV}}ing {{s:IN}}to a {{s:BET}}ter one {{s:A}}nytime {{s:SOON}}{{f}}\n{{p:This|/ðɪs/|ð}} is be{{s:CAUSE}} {{s:HOUSE}} {{p:prices|/ˈpraɪsɪz/|ending /ɪz/}} in {{p:Vietnam|/ˌvjetˈnɑm/|nhấn NAM}} are {{s:GO}}ing {{s:UP}} too {{s:QUICK}}ly for me to even {{s:DREAM}} of {{s:BUY}}ing {{s:A}}ny{{p:thing|/ˈeniθɪŋ/|/θ/}} {{s:BET}}ter{{f}}",
      tipsVi: [
        "Nhấn: DEF-initely, GREAT HOUSE, CAN'T, MOV-ing IN-to, BET-ter, HOUSE prices, VietNAM, QUICK-ly, DREAM, BUY-ing.",
        "Phát âm: prices /ɪz/, this /ð/, thing /θ/, Vietnam nhấn âm cuối.",
        "Ngữ điệu: Definitely xuống ↘ như câu trả lời chắc; cả bài kết ↘.",
      ],
      markedUs:
        "{{p:Definitely|/ˈdefɪnətli/|ngắt nhẹ sau từ này}}{{f}}\nIt's {{k:a‿GREAT}} {{s:HOUSE}} {{p:and|/ən/|and → n}} I {{s:CAN'T}} {{s:SEE}} my{{s:SELF}} {{s:MOV}}ing {{s:IN}}{{p:to|/tə/|schwa}} a {{p:better|/ˈbedər/|flap T: T giữa 2 nguyên âm → D mềm}} one {{s:A}}nytime {{s:SOON}}{{f}}\n{{p:This|/ðɪs/|ð}} is be{{s:CAUSE}} {{s:HOUSE}} {{p:prices|/ˈpraɪsɪz/|/ɪz/}} {{k:in‿Viet}}{{p:nam|/ˌvjetˈnɑm/|nhấn NAM}} are {{k:going‿UP}} too {{s:QUICK}}ly {{p:for|/fər/|fur}} me {{p:to|/tə/|schwa}} even {{s:DREAM}} {{k:of‿BUY}}ing {{s:A}}ny{{p:thing|/ˈeniθɪŋ/|/θ/}} {{p:better|/ˈbedər/|flap T + American R}}{{f}}",
      tipsUs: [
        "Flap T: better /ˈbedər/ — lưỡi đập nhẹ, nghe gần D, không bật /t/ cứng.",
        "Linking: going‿up, of‿buying, a‿better. Reductions: and /ən/, to /tə/, for /fər/.",
        "Dynamic: ngắt sau Definitely, rồi nhấn GREAT HOUSE và BET-ter.",
      ],
    },
    {
      qid: "q4",
      plain:
        "My house is located in a small, narrow alleyway in District 10. It is a small neighbourhood so everyone knows each other quite well. I think it's a good environment and area to live in.",
      marked:
        "My {{s:HOUSE}} is {{s:LO}}cated in a {{s:SMALL}}, {{s:NAR}}row {{p:alleyway|/ˈæliˌweɪ/|nhấn AL; /æ/ không /e/}} in {{s:DIS}}trict {{s:TEN}}{{f}}\nIt is a {{s:SMALL}} {{p:neighbourhood|/ˈneɪbərˌhʊd/|nhấn NEI; /h/ rõ}} so {{s:EV}}eryone {{s:KNOWS}} each {{s:OTH}}er quite {{s:WELL}}{{f}}\nI {{s:THINK}} it's a good {{p:environment|/ɪnˈvaɪrənmənt/|nhấn VI; ending /t/}} and {{s:A}}rea to {{s:LIVE}} {{s:IN}}{{f}}",
      tipsVi: [
        "Nhấn: HOUSE, LO-cated, NAR-row, AL-leyway, Dis-trict TEN, NEI-ghbourhood, EV-eryone, LIVE IN.",
        "Phát âm: alleyway /æ/, neighbourhood có /h/, environment kết /t/.",
        "Ngữ điệu: 3 câu kể, mỗi câu xuống ↘ ở cuối.",
      ],
      markedUs:
        "My {{s:HOUSE}} is {{s:LO}}cated {{k:in‿a}} {{s:SMALL}}, {{s:NAR}}row {{p:alleyway|/ˈæliˌweɪ/|nhấn AL}} {{k:in‿District}} {{s:TEN}}{{f}}\nIt is {{k:a‿SMALL}} {{p:neighborhood|/ˈneɪbərhʊd/|American R ở -bor-}} so {{s:EV}}eryone {{s:KNOWS}} each {{s:OTH}}er quite {{s:WELL}}{{f}}\nI {{s:THINK}} it's {{k:a‿good}} {{p:environment|/ɪnˈvaɪrənmənt/|American R + ending /t/}} {{p:and|/ən/|and → n}} {{p:area|/ˈeriə/|American R}} {{p:to|/tə/|schwa}} {{s:LIVE}} {{s:IN}}{{f}}",
      tipsUs: [
        "US R: neighborhood /ˈneɪbər-/, environment /ˈvaɪrən-/, area /ˈeriə/.",
        "Linking: in‿a, in‿District, a‿small. Reductions: and /ən/, to /tə/.",
        "Câu kể: cuối câu xuống ↘; giữ nhịp SMALL, NAR-row, TEN, WELL, LIVE IN.",
      ],
    },
    {
      qid: "q5",
      plain:
        "Not really. There are only 3 rooms in my house, including the living room, the kitchen, and the bedroom. I don't think having too many rooms in the house is necessary though - it usually means house maintenance is more difficult!",
      marked:
        "{{s:NOT}} {{s:REA}}lly{{f}}\n{{p:There|/ðer/|ð}} are {{s:ON}}ly {{s:THREE}} {{s:ROOMS}} in my {{s:HOUSE}}{{r}} in{{s:CLUD}}ing {{p:the|/ðə/|ð}} {{s:LIV}}ing room{{r}} {{p:the|/ðə/|ð}} {{s:KITCH}}en{{r}} and {{p:the|/ðə/|ð}} {{s:BED}}room{{f}}\nI {{s:DON'T}} {{s:THINK}} {{s:HAV}}ing too {{s:MA}}ny {{s:ROOMS}} in {{p:the|/ðə/|ð}} {{s:HOUSE}} is {{p:necessary|/ˈnesəˌseri/|nhấn NES}} {{p:though|/ðoʊ/|ð}} — it {{s:U}}sually means {{s:HOUSE}} {{p:maintenance|/ˈmeɪntənəns/|nhấn MAIN}} is more {{s:DIF}}ficult{{f}}",
      tipsVi: [
        "Nhấn: NOT REA-lly, THREE ROOMS, living ROOM, KITCHen, BEDroom, NES-essary, MAIN-tenance, DIF-ficult.",
        "Phát âm: there / the / though = /ð/; necessary nhấn âm 1.",
        "Ngữ điệu list: living room ↗ kitchen ↗ and bedroom ↘.",
      ],
      markedUs:
        "{{s:NOT}} {{s:REA}}lly{{f}}\n{{p:There|/ðer/|American R}} are {{s:ON}}ly {{s:THREE}} {{s:ROOMS}} {{k:in‿my}} {{s:HOUSE}}{{r}} in{{s:CLUD}}ing {{p:the|/ðə/|ð}} {{s:LIV}}ing room{{r}} {{p:the|/ðə/|ð}} {{s:KITCH}}en{{r}} {{p:and|/ən/|and → n}} {{p:the|/ðə/|ð}} {{s:BED}}room{{f}}\nI {{s:DON'T}} {{s:THINK}} {{s:HAV}}ing too {{s:MA}}ny {{s:ROOMS}} {{k:in‿the}} {{s:HOUSE}} is {{p:necessary|/ˈnesəˌseri/|nhấn NES}} {{p:though|/ðoʊ/|ð}} — it {{s:U}}sually means {{s:HOUSE}} {{p:maintenance|/ˈmeɪntənəns/|nhấn MAIN}} is more {{s:DIF}}ficult{{f}}",
      tipsUs: [
        "US: there /ðer/ có American R; though /ðoʊ/.",
        "Reductions: and /ən/ trong list. Linking: in‿my, in‿the.",
        "List: living room ↗ kitchen ↗ and bedroom ↘ — giữ nhịp, không nhấn and.",
      ],
    },
    {
      qid: "q6",
      plain:
        "It will definitely have to be the bedroom. The reason is that it is the room which best shows my personality. I painted the walls blue as it is my favourite colour, and I also have a lot of ornaments to decorate the room.",
      marked:
        "It will {{p:definitely|/ˈdefɪnətli/|nhấn DEF}} have to be {{p:the|/ðə/|ð}} {{s:BED}}room{{f}}\n{{p:The|/ðə/|ð}} {{s:REA}}son is {{p:that|/ðæt/|ð}} it is {{p:the|/ðə/|ð}} {{s:ROOM}} which {{s:BEST}} {{p:shows|/ʃoʊz/|/ʃ/ + ending /z/}} my {{p:personality|/ˌpɜrsəˈnæləti/|nhấn NAL}}{{f}}\nI {{s:PAINT}}ed {{p:the|/ðə/|ð}} {{s:WALLS}} {{s:BLUE}} as it is my {{p:favourite|/ˈfeɪvərɪt/|nhấn FAV}} {{s:COL}}our{{r}} and I {{s:AL}}so have a {{s:LOT}} of {{p:ornaments|/ˈɔrnəmənts/|nhấn OR; ending /s/}} to {{s:DEC}}orate {{p:the|/ðə/|ð}} {{s:ROOM}}{{f}}",
      tipsVi: [
        "Nhấn: BED-room, REA-son, per-so-NAL-ity, PAINT-ed, WALLS BLUE, FAV-ourite, OR-naments, DEC-orate.",
        "Phát âm: shows /ʃ/ + /z/, favourite /ˈfeɪvərɪt/, ornaments /s/ vì sau /t/.",
        "Ngữ điệu: blue ↗ vì còn mệnh đề and; cuối câu ↘.",
      ],
      markedUs:
        "It will {{p:definitely|/ˈdefɪnətli/|nhấn DEF}} have {{p:to|/tə/|schwa}} be {{p:the|/ðə/|ð}} {{s:BED}}room{{f}}\n{{p:The|/ðə/|ð}} {{s:REA}}son is {{p:that|/ðət/|that yếu}} it is {{p:the|/ðə/|ð}} {{s:ROOM}} which {{s:BEST}} {{p:shows|/ʃoʊz/|/ʃ/ + /z/}} my {{p:personality|/ˌpɜrsəˈnæləti/|American R}}{{f}}\nI {{s:PAINT}}ed {{p:the|/ðə/|ð}} {{s:WALLS}} {{s:BLUE}} as it is my {{p:favourite|/ˈfeɪvərɪt/|American R; US nói favorite}} {{s:COL}}our{{r}} {{p:and|/ən/|and → n}} I {{s:AL}}so have {{k:a‿LOT}} {{k:of‿}}{{p:ornaments|/ˈɔrnəmənts/|American R + ending /s/}} {{p:to|/tə/|schwa}} {{s:DEC}}orate {{p:the|/ðə/|ð}} {{s:ROOM}}{{f}}",
      tipsUs: [
        "US R: personality /ˈpɜrsə-/, favourite /ˈfeɪvərɪt/, ornaments /ˈɔrnə-/.",
        "Reductions: to /tə/, that /ðət/, and /ən/. Linking: a‿lot, of‿ornaments.",
        "blue ↗ vì còn and; ROOM cuối ↘.",
      ],
    },
    {
      qid: "q7",
      plain:
        "I like to keep things simple when it comes to decoration. I use some abstract paintings to add more charm and personality to the living room. As for the bedroom, I hang my wedding photos on the walls, along with some photos of my baby.",
      marked:
        "I {{s:LIKE}} to keep {{p:things|/θɪŋz/|/θ/ + /z/}} {{s:SIM}}ple when it {{s:COMES}} to {{p:decoration|/ˌdekəˈreɪʃən/|nhấn RA; /ʃ/}}{{f}}\nI {{s:USE}} some {{p:abstract|/ˈæbstrækt/|nhấn AB; /æ/}} {{s:PAINT}}ings to {{s:ADD}} more {{s:CHARM}} and {{p:personality|/ˌpɜrsəˈnæləti/|nhấn NAL}} to {{p:the|/ðə/|ð}} {{s:LIV}}ing room{{f}}\nAs for {{p:the|/ðə/|ð}} {{s:BED}}room{{r}} I {{s:HANG}} my {{s:WED}}ding {{s:PHO}}tos on {{p:the|/ðə/|ð}} {{s:WALLS}}{{r}} a{{s:LONG}} {{p:with|/wɪð/|ð}} some {{s:PHO}}tos of my {{s:BA}}by{{f}}",
      tipsVi: [
        "Nhấn: LIKE, SIM-ple, deco-RA-tion, AB-stract, PAINT-ings, CHARM, BED-room, HANG, WED-ding PHOTOS, WALLS, BA-by.",
        "Phát âm: things /θ/, decoration /ʃ/, abstract /æ/, with /ð/.",
        "Ngữ điệu: bedroom ↗ và walls ↗ vì câu còn tiếp; baby ↘.",
      ],
      markedUs:
        "I {{s:LIKE}} {{p:to|/tə/|schwa}} keep {{p:things|/θɪŋz/|/θ/ + /z/}} {{s:SIM}}ple when it {{s:COMES}} {{p:to|/tə/|schwa}} {{p:decoration|/ˌdekəˈreɪʃən/|nhấn RA}}{{f}}\nI {{s:USE}} some {{p:abstract|/ˈæbstrækt/|nhấn AB}} {{s:PAINT}}ings {{p:to|/tə/|schwa}} {{s:ADD}} more {{s:CHARM}} {{p:and|/ən/|and → n}} {{p:personality|/ˌpɜrsəˈnæləti/|American R}} {{p:to|/tə/|schwa}} {{p:the|/ðə/|ð}} {{s:LIV}}ing room{{f}}\nAs {{p:for|/fər/|fur}} {{p:the|/ðə/|ð}} {{s:BED}}room{{r}} I {{s:HANG}} my {{s:WED}}ding {{s:PHO}}tos {{k:on‿the}} {{s:WALLS}}{{r}} a{{s:LONG}} {{p:with|/wɪð/|ð}} some {{s:PHO}}tos {{k:of‿my}} {{s:BA}}by{{f}}",
      tipsUs: [
        "Reductions: to /tə/ lặp lại nhiều — nói rất nhẹ, không /tuː/.",
        "US: personality /ˈpɜrsə-/. Linking: on‿the, of‿my. for /fər/.",
        "bedroom ↗, walls ↗ vì câu còn tiếp; baby ↘.",
      ],
    },
    {
      qid: "q8",
      plain:
        "I quite like the minimalist style so I try not to clutter my room with a lot of furniture. In fact, I only have the basics: for my bedroom, I only have a bed, a closet and a small lamp. I feel like having less furniture can help save a lot of space.",
      marked:
        "I {{s:QUITE}} {{s:LIKE}} {{p:the|/ðə/|ð}} {{p:minimalist|/ˈmɪnɪməlɪst/|nhấn MIN}} {{s:STYLE}} so I {{s:TRY}} {{s:NOT}} to {{p:clutter|/ˈklʌtər/|nhấn CLUT}} my {{s:ROOM}} {{p:with|/wɪð/|ð}} a {{s:LOT}} of {{p:furniture|/ˈfɜrnɪʧər/|nhấn FUR; /ʧ/}}{{f}}\nIn {{s:FACT}}{{r}} I {{s:ON}}ly have {{p:the|/ðə/|ð}} {{s:BA}}sics{{r}} for my {{s:BED}}room{{r}} I {{s:ON}}ly have a {{s:BED}}{{r}} a {{s:CLOS}}et and a {{s:SMALL}} {{s:LAMP}}{{f}}\nI {{s:FEEL}} like {{s:HAV}}ing {{s:LESS}} {{p:furniture|/ˈfɜrnɪʧər/|nhấn FUR}} can help {{s:SAVE}} a {{s:LOT}} of {{s:SPACE}}{{f}}",
      tipsVi: [
        "Nhấn: QUITE LIKE, MIN-imalist, CLUT-ter, FUR-niture, BA-sics, BED, CLOSet, SMALL LAMP, SAVE SPACE.",
        "Phát âm: furniture /ˈfɜrnɪʧər/, clutter nhấn âm 1, with /ð/.",
        "Ngữ điệu list: bed ↗ closet ↗ and a small lamp ↘.",
      ],
      markedUs:
        "I {{s:QUITE}} {{s:LIKE}} {{p:the|/ðə/|ð}} {{p:minimalist|/ˈmɪnɪməlɪst/|nhấn MIN}} {{s:STYLE}} so I {{s:TRY}} {{s:NOT}} {{p:to|/tə/|schwa}} {{p:clutter|/ˈklʌdər/|flap T + American R}} my {{s:ROOM}} {{p:with|/wɪð/|ð}} {{k:a‿LOT}} {{k:of‿furniture}} {{p:furniture|/ˈfɜrnɪtʃər/|American R}}{{f}}\n{{k:In‿FACT}}{{r}} I {{s:ON}}ly have {{p:the|/ðə/|ð}} {{s:BA}}sics{{r}} {{p:for|/fər/|fur}} my {{s:BED}}room{{r}} I {{s:ON}}ly have {{k:a‿BED}}{{r}} {{k:a‿CLOS}}et {{p:and|/ən/|and → n}} {{k:a‿SMALL}} {{s:LAMP}}{{f}}\nI {{s:FEEL}} like {{s:HAV}}ing {{s:LESS}} {{p:furniture|/ˈfɜrnɪtʃər/|American R}} can help {{s:SAVE}} {{k:a‿LOT}} {{k:of‿SPACE}}{{f}}",
      tipsUs: [
        "Flap T: clutter /ˈklʌdər/ — T trước -er nghe như D mềm.",
        "US R: furniture /ˈfɜrnɪtʃər/. Reductions: to /tə/, for /fər/, and /ən/.",
        "List: bed ↗ closet ↗ and a small lamp ↘. Linking: of‿furniture, of‿space.",
      ],
    },
    {
      qid: "q9",
      plain:
        "My house is located in the center of the city so there are quite a lot of facilities. To be more specific, there is a park within a km of my place, and a supermarket just opposite the street. Unfortunately, there's no shopping mall in the area so I have to travel quite a long way if I need to go on a shopping spree.",
      marked:
        "My {{s:HOUSE}} is {{s:LO}}cated in {{p:the|/ðə/|ð}} {{s:CEN}}ter of {{p:the|/ðə/|ð}} {{s:CIT}}y so {{p:there|/ðer/|ð}} are {{s:QUITE}} a {{s:LOT}} of {{p:facilities|/fəˈsɪlətiz/|nhấn SIL; ending /z/}}{{f}}\nTo be more spe{{s:CIF}}ic{{r}} {{p:there|/ðer/|ð}} is a {{s:PARK}} wi{{s:THIN}} a {{s:KM}} of my {{s:PLACE}}{{r}} and a {{p:supermarket|/ˈsupərˌmɑrkɪt/|nhấn SU}} just {{s:OP}}posite {{p:the|/ðə/|ð}} {{s:STREET}}{{f}}\n{{p:Unfortunately|/ʌnˈfɔrʧənətli/|nhấn FOR}}{{r}} {{p:there's|/ðerz/|ð + /z/}} {{s:NO}} {{s:SHOP}}ping mall in {{p:the|/ðə/|ð}} {{s:A}}rea so I have to {{s:TRAV}}el quite a {{s:LONG}} {{s:WAY}} if I need to go on a {{s:SHOP}}ping {{p:spree|/spri/|/spr/ nối, không tách}}{{f}}",
      tipsVi: [
        "Nhấn: CEN-ter, fa-CIL-ities, PARK, super-MAR-ket (nhấn SU), OP-posite STREET, un-FOR-tunately, TRAV-el, shopping SPREE.",
        "Phát âm: facilities /z/, supermarket nhấn âm 1, spree /spr/ một cụm.",
        "Ngữ điệu: specific ↗, place ↗ vì còn supermarket; Unfortunately ↗ rồi giải thích ↘.",
      ],
      markedUs:
        "My {{s:HOUSE}} is {{s:LO}}cated {{k:in‿the}} {{p:center|/ˈsentər/|American R}} {{k:of‿the}} {{s:CIT}}y so {{p:there|/ðer/|American R}} are {{s:QUITE}} {{k:a‿LOT}} {{k:of‿facilities}} {{p:facilities|/fəˈsɪlətiz/|nhấn SIL + /z/}}{{f}}\n{{p:To|/tə/|schwa}} be more spe{{s:CIF}}ic{{r}} {{p:there|/ðer/|American R}} is {{k:a‿PARK}} wi{{s:THIN}} {{k:a‿KM}} {{k:of‿my}} {{s:PLACE}}{{r}} {{p:and|/ən/|and → n}} {{k:a‿supermarket}} {{p:supermarket|/ˈsupərˌmɑrkɪt/|American R; nhấn SU}} just {{s:OP}}posite {{p:the|/ðə/|ð}} {{s:STREET}}{{f}}\n{{p:Unfortunately|/ʌnˈfɔrtʃənətli/|ngắt nhẹ; American R}}{{r}} {{p:there's|/ðerz/|American R + /z/}} {{s:NO}} {{s:SHOP}}ping mall {{k:in‿the}} {{s:A}}rea so I have {{p:to|/tə/|schwa}} {{s:TRAV}}el quite {{k:a‿LONG}} {{s:WAY}} if I need {{p:to|/tə/|schwa}} go {{k:on‿a}} {{s:SHOP}}ping {{p:spree|/spri/|/spr/ một cụm}}{{f}}",
      tipsUs: [
        "US R: center /ˈsentər/, there /ðer/, supermarket /ˈsupər-/, Unfortunately /ˈfɔrtʃə-/.",
        "Linking: in‿the, of‿the, of‿facilities, a‿park, on‿a. Reductions: to /tə/, and /ən/.",
        "Dynamic: specific ↗, Unfortunately ↗ rồi giải thích ↘ — đổi tốc độ, đừng đọc đều một giọng.",
      ],
    },
  ],

  pronunciation: [
    {
      word: "with",
      ipa: "/wɪð/",
      focus: "sound /ð/",
      tipVi: "Lưỡi chạm nhẹ răng trên — đừng đọc thành /d/ hoặc /z/.",
      exampleSentence: "I'm living with my housemate.",
    },
    {
      word: "rules",
      ipa: "/rulz/",
      focus: "ending /z/",
      tipVi: "Âm cuối hữu thanh /z/ — kéo dài nhẹ, đừng nuốt mất.",
      exampleSentence: "She always follows the rules.",
    },
    {
      word: "moved",
      ipa: "/muvd/",
      focus: "ending /d/",
      tipVi: "Past tense: /d/ sau hữu thanh — moved /muvd/, không /muvt/.",
      exampleSentence: "He moved out when he was 18.",
    },
    {
      word: "spacious",
      ipa: "/ˈspeɪʃəs/",
      focus: "sound /ʃ/ + stress SPEI-",
      tipVi: "Nhấn âm 1; /ʃ/ như 'she', không /s/.",
      exampleSentence: "It's not a really spacious flat.",
    },
    {
      word: "facilities",
      ipa: "/fəˈsɪlətiz/",
      focus: "stress -SIL- + ending /z/",
      tipVi: "Nhấn âm 2 (si); số nhiều kết /z/.",
      exampleSentence: "There are many facilities near my home.",
    },
  ],
};

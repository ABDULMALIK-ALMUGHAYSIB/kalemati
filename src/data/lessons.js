export const lessons = [
  {
    id: "parts-of-speech",
    title: "Parts of Speech",
    description: "The basic building blocks every English sentence is made of.",
    category: "Grammar",
    duration: "4 min",
    level: "Beginner",
    sections: [
      {
        title: "Noun — الاسم",
        body: "اسم شخص أو شيء أو حيوان أو مكان أو نبات.",
        examples: ["Teacher", "Phone", "Cat", "Riyadh", "Rose"]
      },
      {
        title: "Verb — الفعل",
        body: "يدل على الحدث أو الفعل اللي يصير.",
        examples: ["Write", "Listen", "Jump"]
      },
      {
        title: "Pronoun — الضمير",
        body: "يحل محل الاسم بالجملة عشان ما نكرره.",
        examples: ["He", "She", "They", "It"]
      },
      {
        title: "Adjective — الصفة",
        body: "كلمة تصف شخص أو شيء، وعادة تجيك قبل الاسم.",
        examples: ["Smart", "New", "Expensive"]
      },
      {
        title: "Adverb — الحال",
        body: "تظهر كيف صار الفعل، وعادة تجي بعده بالجملة.",
        examples: ["Carefully", "Loudly", "Well"]
      },
      {
        title: "Preposition — حرف الجر",
        body: "كلمة تربط أجزاء الجملة ببعض، زي (في – من – إلى – على).",
        examples: ["At the office", "From Jeddah", "On the table"]
      }
    ]
  },
  {
    id: "subject-pronouns",
    title: "Subject Pronouns",
    description: "The pronouns that act as the subject of a sentence.",
    category: "Grammar",
    duration: "3 min",
    level: "Beginner",
    sections: [
      { title: "I — أنا", body: "للمتكلم.", examples: ["I study every night."] },
      { title: "You — أنت / أنتِ / أنتم", body: "للمخاطَب.", examples: ["You study every night."] },
      { title: "He — هو", body: "لمذكر غائب.", examples: ["He studies every night."] },
      { title: "She — هي", body: "لمؤنث غائب.", examples: ["She studies every night."] },
      { title: "It — لغير العاقل", body: "للأشياء والحيوانات.", examples: ["It runs fast."] },
      { title: "We — نحن", body: "للمتكلمين.", examples: ["We study every night."] },
      { title: "They — هم / هما", body: "لجمع الغائبين.", examples: ["They study every night."] }
    ],
    summary: [
      ["Used with He / She / It?", "Add -s, -es, or -ies to the verb"],
      ["Used with I / You / We / They?", "Keep the verb in its base form"]
    ]
  },
  {
    id: "prepositions",
    title: "Prepositions",
    description: "The small words that show time, place, and relationships.",
    category: "Grammar",
    duration: "4 min",
    level: "Beginner",
    sections: [
      {
        title: "Time — حروف جر الوقت",
        body: "at للساعات، on للأيام، in للشهور والسنوات.",
        examples: ["at 6 pm (ساعات)", "on Friday (أيام)", "in July (شهور)"]
      },
      {
        title: "Place — حروف جر المكان",
        body: "تحدد موقع الشيء.",
        examples: [
          "in (في)",
          "on (على)",
          "to (إلى)",
          "into (بداخل)",
          "next to (بجانب)",
          "between (بين)",
          "in front of (أمام)",
          "under (تحت)"
        ]
      },
      {
        title: "General — حروف جر عامة",
        body: "تستخدم بمعاني متنوعة ضمن الجملة.",
        examples: [
          "by (بواسطة)",
          "with (مع)",
          "without (بدون)",
          "within (خلال)",
          "before (قبل)",
          "after (بعد)",
          "for (لأجل)",
          "about (عن)",
          "during (أثناء)"
        ]
      }
    ]
  },
  {
    id: "singular-plural",
    title: "Singular & Plural Nouns",
    description: "How to turn one noun into more than one.",
    category: "Grammar",
    duration: "5 min",
    level: "Beginner",
    sections: [
      {
        title: "القاعدة العامة",
        body: "في أغلب الأسماء، بس نضيف s.",
        examples: ["Car → Cars", "Phone → Phones", "Table → Tables"]
      },
      {
        title: "تنتهي بـ s, sh, ch, x, z",
        body: "نضيف es.",
        examples: ["Glass → Glasses", "Dish → Dishes", "Watch → Watches", "Box → Boxes"]
      },
      {
        title: "تنتهي بـ o",
        body: "بعضها يأخذ es، بعضها s بس، وبعضها الاثنين يصحان.",
        examples: ["Hero → Heroes", "Photo → Photos", "Volcano → Volcanos / Volcanoes"]
      },
      {
        title: "تنتهي بـ y",
        body: "لو قبلها حرف ساكن: نحذف y ونضيف ies. لو قبلها حرف علة: نضيف s بس.",
        examples: ["City → Cities", "Baby → Babies", "Boy → Boys", "Monkey → Monkeys"]
      },
      {
        title: "جموع شاذة",
        body: "ما تتبع قاعدة ثابتة، لازم تحفظها.",
        examples: ["Man → Men", "Woman → Women", "Foot → Feet", "Mouse → Mice"]
      }
    ],
    commonMistakes: [
      { wrong: "Two mans", correct: "Two men" },
      { wrong: "Many boxs", correct: "Many boxes" },
      { wrong: "Three citys", correct: "Three cities" }
    ]
  },
  {
    id: "articles",
    title: "Articles: A, An, The",
    description: "When to use a, an, and the before a noun.",
    category: "Grammar",
    duration: "3 min",
    level: "Beginner",
    sections: [
      {
        title: "A",
        body: "تُستخدم قبل اسم مفرد معدود يبدأ بصوت ساكن.",
        examples: ["a laptop", "a chair", "a university"]
      },
      {
        title: "An",
        body: "تُستخدم قبل اسم مفرد معدود يبدأ بصوت علّة (a, e, i, o, u أو حرف ساكن غير منطوق).",
        examples: ["an orange", "an idea", "an hour"]
      },
      {
        title: "The",
        body: "تُستخدم مع اسم محدد ومعروف، مفرد كان أو جمع.",
        examples: ["The manager approved the request.", "The students finished the exam."]
      }
    ],
    tips: [
      "العبرة بالصوت مو بالحرف المكتوب — hour تبدأ بصوت علّة رغم إنها تبدأ بحرف h."
    ]
  },
  {
    id: "adjectives",
    title: "Adjectives",
    description: "Words that describe a noun or pronoun.",
    category: "Grammar",
    duration: "3 min",
    level: "Beginner",
    sections: [
      {
        title: "الوصف",
        body: "الصفة تصف الاسم أو الضمير، وعادة تجي قبله بالجملة.",
        examples: ["Tall", "Cheap", "Difficult", "Friendly"]
      }
    ],
    commonMistakes: [{ wrong: "They are talls employees.", correct: "They are tall employees." }],
    tips: ["الصفات ثابتة دايمًا ما تاخذ s للجمع."]
  },
  {
    id: "adverbs",
    title: "Adverbs",
    description: "Words that show how, when, or where an action happens.",
    category: "Grammar",
    duration: "4 min",
    level: "Beginner",
    sections: [
      {
        title: "صفة + ly",
        body: "أغلب الأحوال تتكون من إضافة ly للصفة.",
        examples: ["Careful → Carefully", "Quiet → Quietly", "Clear → Clearly"]
      },
      {
        title: "نفس شكل الصفة",
        body: "بعض الأحوال تاخذ نفس شكل الصفة بدون أي تغيير.",
        examples: ["Fast → Fast", "Hard → Hard", "Early → Early"]
      },
      {
        title: "أشكال شاذة",
        body: "بعض الأحوال تختلف تمامًا عن شكل الصفة.",
        examples: ["Good → Well", "Bad → Badly"]
      }
    ],
    commonMistakes: [{ wrong: "He did it good.", correct: "He did it well." }]
  },
  {
    id: "sentence-structure",
    title: "Sentence Structure",
    description: "The basic formula behind every English sentence.",
    category: "Grammar",
    duration: "3 min",
    level: "Beginner",
    sections: [
      {
        title: "التركيب",
        body: "فاعل + فعل + تكملة (صفة، أو جار ومجرور، أو مفعول به).",
        examples: ["Sara is a teacher.", "They study hard.", "Omar runs quickly.", "We arrived at 6 p.m.", "She called Layla."]
      }
    ]
  },
  {
    id: "simple-present",
    title: "Simple Present",
    description: "For habits, routines, and things that are generally true.",
    category: "Grammar",
    duration: "4 min",
    level: "Beginner",
    sections: [
      {
        title: "التكوين",
        body: "فاعل جمع (I, You, We, They) + فعل بصيغته الأساسية. فاعل مفرد (He, She, It) + فعل + s / es / ies.",
        examples: ["They travel every summer.", "He travels every summer.", "She studies at night."]
      }
    ],
    tips: ["يُستخدم للتعبير عن العادات والروتين اليومي والحقائق الثابتة."],
    summary: [
      ["Form with I / You / We / They?", "Base verb"],
      ["Form with He / She / It?", "Verb + s / es / ies"],
      ["Used for?", "Habits, routines, and facts"]
    ]
  },
  {
    id: "simple-past",
    title: "Simple Past",
    description: "For actions that already finished in the past.",
    category: "Grammar",
    duration: "4 min",
    level: "Beginner",
    sections: [
      {
        title: "التكوين",
        body: "فاعل + فعل + d / ed / ied.",
        examples: ["She arrived early.", "He traveled last month.", "They studied for the test."]
      },
      {
        title: "أفعال شاذة",
        body: "بعض الأفعال ما تتبع قاعدة d/ed وتحتاج حفظ.",
        examples: ["Go → Went", "Eat → Ate", "See → Saw"]
      }
    ],
    tips: ["يدل على شيء صار وانتهى بالماضي، أو عادة كنت تسويها بالماضي."]
  },
  {
    id: "simple-future",
    title: "Simple Future",
    description: "For quick decisions, predictions, and future facts.",
    category: "Grammar",
    duration: "3 min",
    level: "Beginner",
    sections: [
      {
        title: "التكوين",
        body: "فاعل + will + فعل بصيغته الأساسية.",
        examples: ["It will snow.", "She will call us.", "I will answer the door."]
      }
    ],
    tips: [
      "يُستخدم للقرارات السريعة.",
      "يُستخدم للتوقع غير المبني على دليل.",
      "يُستخدم للتعبير عن شيء راح يصير بالمستقبل."
    ]
  },
  {
    id: "present-continuous",
    title: "Present Continuous",
    description: "For something happening right now.",
    category: "Grammar",
    duration: "3 min",
    level: "Beginner",
    sections: [
      {
        title: "التكوين",
        body: "I → am + فعل + ing. He / She / It → is + فعل + ing. We / You / They → are + فعل + ing.",
        examples: ["I am writing an email.", "He is cooking dinner.", "They are studying for the exam."]
      }
    ],
    tips: ["يُستخدم للتعبير عن شيء يحدث الآن أو في هذه اللحظة."]
  },
  {
    id: "past-continuous",
    title: "Past Continuous",
    description: "For an action that was in progress in the past.",
    category: "Grammar",
    duration: "3 min",
    level: "Intermediate",
    sections: [
      {
        title: "التكوين",
        body: "I / He / She / It → was + فعل + ing. We / You / They → were + فعل + ing.",
        examples: ["When the phone rang, I was cooking dinner.", "Yesterday at 9 pm, I was reading a book."]
      }
    ],
    tips: [
      "يدل على شيء كان مستمرًا بالماضي لما قطعه حدث آخر.",
      "يدل على شيء كان مستمرًا في وقت محدد بالماضي."
    ]
  },
  {
    id: "future-continuous",
    title: "Future Continuous",
    description: "For an action that will be in progress at a specific future time.",
    category: "Grammar",
    duration: "3 min",
    level: "Intermediate",
    sections: [
      {
        title: "التكوين",
        body: "فاعل + will be + فعل + ing.",
        examples: ["At this time tomorrow, I will be traveling.", "They will be studying next week at 8 pm."]
      }
    ],
    tips: ["يُستخدم للتعبير عن فعل سيكون مستمرًا في وقت محدد بالمستقبل."]
  },
  {
    id: "helper-verbs",
    title: "Helper Verbs: Be, Do, Have",
    description: "The three most common helper verbs and how they change.",
    category: "Grammar",
    duration: "4 min",
    level: "Beginner",
    sections: [
      {
        title: "Verb to Be — يكون",
        body: "am / is / are ← was / were ← been. يأتي بعده صفة أو اسم أو رقم أو جار ومجرور.",
        examples: ["They are at the meeting.", "He is a manager.", "I am ready.", "She is 25 years old."]
      },
      {
        title: "Verb to Do — يعمل / يفعل",
        body: "do / does ← did ← done.",
        examples: ["I do my work every day."]
      },
      {
        title: "Verb to Have — يمتلك",
        body: "have / has ← had ← had.",
        examples: ["I have a laptop."]
      }
    ]
  },
  {
    id: "question-words",
    title: "Question Words",
    description: "The core words used to ask questions in English.",
    category: "Grammar",
    duration: "3 min",
    level: "Beginner",
    sections: [
      { title: "What — ايش", body: "للسؤال عن شيء.", examples: ["What is your job?"] },
      { title: "When — متى", body: "للسؤال عن الوقت.", examples: ["When is the meeting?"] },
      { title: "Where — وين", body: "للسؤال عن المكان.", examples: ["Where do you live?"] },
      { title: "Why — ليش", body: "للسؤال عن السبب.", examples: ["Why were you late?"] },
      { title: "Who — مين", body: "للسؤال عن شخص.", examples: ["Who called you?"] },
      { title: "How — كيف", body: "للسؤال عن الطريقة أو الحال.", examples: ["How did you fix it?"] },
      { title: "Which — أي", body: "للاختيار بين أشياء محددة.", examples: ["Which laptop is yours?"] }
    ]
  },
  {
    id: "forming-questions",
    title: "Forming Questions",
    description: "How to build Yes/No questions and Wh-questions correctly.",
    category: "Grammar",
    duration: "4 min",
    level: "Intermediate",
    sections: [
      {
        title: "Yes / No Questions",
        body: "الفعل المساعد + فاعل + تكملة؟",
        examples: ["Are you free?", "Does she work here?"],
        correct: "Are you free? → Yes, I am. / No, I'm not.",
        wrong: "You are free? → غلط من ناحية ترتيب الفعل المساعد."
      },
      {
        title: "Wh Questions",
        body: "أداة استفهام + الفعل المساعد + الفاعل + الفعل الأساسي + تكملة؟",
        examples: ["When did you wake up?", "Where does he work?"],
        correct: "When did you wake up? → I woke up at 7.",
        wrong: "When you did wake up? → غلط بترتيب الكلمات."
      }
    ],
    goldenRules: [
      { correct: "Does he work here?", wrong: "Does he works here?" },
      { correct: "Where did you go?", wrong: "Where you did go?" }
    ]
  }
];

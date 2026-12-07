/*
 * Site content — edit this file to change what the site says.
 *
 * tracks: the four timeline tracks and their clips.
 *   start / len are in seconds on the timeline (the timeline is 300 s long).
 *   kind: 'product' | 'design' | 'video' | 'about' | 'contact' | 'next'
 *   Text in [BRACKETS] is a placeholder waiting for real content.
 *
 * tower: the control tower texts, in English (en) and Hebrew (he).
 *   bc  = radio broadcasts during the flight, by moment.
 *   qa  = [question, answer] pairs shown after landing.
 */
export const tracks = [
  {
    "id": "BUILD",
    "sub": "Products",
    "color": "#D9B54A",
    "bg": "#7A6420",
    "thumb": "#B89A3A",
    "clips": [
      {
        "name": "Loupe'sistant",
        "start": 2,
        "len": 22,
        "kind": "product",
        "caseStudy": true,
        "media": "[LOUPE'SISTANT ANIMATION VIDEO]",
        "body": "Premiere Pro plugin that turns a written edit plan into a real timeline. [STATUS]",
        "meta": {
          "what": "Premiere Pro plugin",
          "built": "UXP · ChatGPT"
        }
      },
      {
        "name": "Wonder Valley",
        "start": 30,
        "len": 26,
        "kind": "product",
        "media": "[WONDER VALLEY ANIMATION VIDEO]",
        "body": "Animated interactive children's books in Hebrew. [STATUS]"
      },
      {
        "name": "[RECIPE APP]",
        "start": 62,
        "len": 22,
        "kind": "product",
        "media": "[RECIPE APP VIDEO]",
        "body": "[ONE-LINE DESCRIPTION] [STATUS]"
      },
      {
        "name": "[NEXT PRODUCT]",
        "start": 120,
        "len": 26,
        "kind": "product",
        "body": "[ONE-LINE DESCRIPTION] [STATUS]"
      },
      {
        "name": "+ YOUR NEXT PROJECT",
        "start": 88,
        "len": 24,
        "kind": "next",
        "body": "Tell me what you imagine. I read every idea and get back to you."
      }
    ]
  },
  {
    "id": "V2",
    "sub": "Design",
    "color": "#A996D9",
    "bg": "#5E4E86",
    "thumb": "#8D7CB8",
    "clips": [
      {
        "name": "[DESIGN PROJECT]",
        "start": 10,
        "len": 22,
        "kind": "design",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "[DESIGN PROJECT]",
        "start": 54,
        "len": 26,
        "kind": "design",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "[DESIGN PROJECT]",
        "start": 108,
        "len": 30,
        "kind": "design",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "[DESIGN PROJECT]",
        "start": 200,
        "len": 30,
        "kind": "design",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "+ YOUR NEXT PROJECT",
        "start": 160,
        "len": 26,
        "kind": "next",
        "body": "Tell me what you imagine. I read every idea and get back to you."
      }
    ]
  },
  {
    "id": "V1",
    "sub": "Video / AI",
    "color": "#6FA8C9",
    "bg": "#2F5E7A",
    "thumb": "#5E8EAE",
    "clips": [
      {
        "name": "[AI VIDEO]",
        "start": 0,
        "len": 24,
        "kind": "video",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "SERGE: ONE OF A KIND",
        "start": 26,
        "len": 30,
        "kind": "video",
        "caseStudy": true,
        "body": "Graphic packaging and chapter titles, in the \"authentication lab\" direction.",
        "meta": {
          "role": "Graphic packaging · chapter titles"
        }
      },
      {
        "name": "[EDIT PROJECT]",
        "start": 60,
        "len": 30,
        "kind": "video",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "[AI VIDEO]",
        "start": 100,
        "len": 34,
        "kind": "video",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "[MUSIC VIDEO]",
        "start": 140,
        "len": 30,
        "kind": "video",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "[COMMERCIAL]",
        "start": 176,
        "len": 34,
        "kind": "video",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "[SHOWREEL]",
        "start": 236,
        "len": 50,
        "kind": "video",
        "body": "[ONE-LINE DESCRIPTION]"
      },
      {
        "name": "+ YOUR NEXT PROJECT",
        "start": 211,
        "len": 24,
        "kind": "next",
        "body": "Tell me what you imagine. I read every idea and get back to you."
      }
    ]
  },
  {
    "id": "A1",
    "sub": "About · Contact",
    "color": "#E7B98F",
    "bg": "#4A3A2E",
    "thumb": "#8A6A52",
    "clips": [
      {
        "name": "ABOUT · VOICE",
        "start": 4,
        "len": 24,
        "kind": "about",
        "audio": true,
        "body": "Hear it from me: a short voice intro, in my own words. [VOICE RECORDING]"
      },
      {
        "name": "CONTACT",
        "start": 72,
        "len": 22,
        "kind": "contact",
        "body": "[EMAIL] · [WHATSAPP] · [INSTAGRAM]"
      },
      {
        "name": "CONTACT",
        "start": 270,
        "len": 26,
        "kind": "contact",
        "body": "[EMAIL] · [WHATSAPP] · [INSTAGRAM]"
      },
      {
        "name": "+ YOUR NEXT PROJECT",
        "start": 120,
        "len": 30,
        "kind": "next",
        "body": "Tell me what you imagine. I read every idea and get back to you."
      }
    ]
  }
];

export const tower = {
  "en": {
    "bc": {
      "pre": [
        "[PRE-TAKEOFF LINE]"
      ],
      "go": [
        "[TAKEOFF LINE]"
      ],
      "first": [
        "[FIRST CATCH LINE]"
      ],
      "build": [
        "[BUILD CATCH LINE]"
      ],
      "design": [
        "[DESIGN CATCH LINE]"
      ],
      "video": [
        "[VIDEO CATCH LINE]"
      ],
      "miss": [
        "[MISSED CLIP LINE]"
      ],
      "zoom": [
        "[ZOOM LINE]"
      ],
      "idle": [
        "[IDLE LINE 1]",
        "[IDLE LINE 2]",
        "[IDLE LINE 3]"
      ],
      "land": [
        "[LANDING LINE]"
      ]
    },
    "greet": "[TOWER GREETING]",
    "qa": [
      [
        "[QUESTION 1]",
        "[ANSWER 1]"
      ],
      [
        "[QUESTION 2]",
        "[ANSWER 2]"
      ],
      [
        "[QUESTION 3]",
        "[ANSWER 3]"
      ],
      [
        "[QUESTION 4]",
        "[ANSWER 4]"
      ],
      [
        "[QUESTION 5]",
        "[ANSWER 5]"
      ]
    ],
    "ui": {
      "you": "YOU",
      "tower": "TOWER",
      "open": "CHANNEL OPEN",
      "talk": "CLICK THE TOWER TO TALK",
      "talkKey": "ENTER · TALK TO THE TOWER",
      "tap": "TAP THE TOWER TO TALK",
      "ask": "ASK THE TOWER",
      "close": "CLOSE",
      "done": "[ALL QUESTIONS ANSWERED LINE]"
    }
  },
  "he": {
    "bc": {
      "pre": [
        "[שורה לפני ההמראה]"
      ],
      "go": [
        "[שורת המראה]"
      ],
      "first": [
        "[שורה לתפיסה ראשונה]"
      ],
      "build": [
        "[שורה לתפיסת BUILD]"
      ],
      "design": [
        "[שורה לתפיסת DESIGN]"
      ],
      "video": [
        "[שורה לתפיסת VIDEO]"
      ],
      "miss": [
        "[שורה לפספוס קליפ]"
      ],
      "zoom": [
        "[שורה לרגע הזום]"
      ],
      "idle": [
        "[שורת אווירה 1]",
        "[שורת אווירה 2]",
        "[שורת אווירה 3]"
      ],
      "land": [
        "[שורת נחיתה]"
      ]
    },
    "greet": "[ברכת פתיחה של המגדל]",
    "qa": [
      [
        "[שאלה 1]",
        "[תשובה 1]"
      ],
      [
        "[שאלה 2]",
        "[תשובה 2]"
      ],
      [
        "[שאלה 3]",
        "[תשובה 3]"
      ],
      [
        "[שאלה 4]",
        "[תשובה 4]"
      ],
      [
        "[שאלה 5]",
        "[תשובה 5]"
      ]
    ],
    "ui": {
      "you": "אתם",
      "tower": "מגדל",
      "open": "ערוץ פתוח",
      "talk": "לחצו על המגדל כדי לדבר",
      "talkKey": "ENTER · דברו עם המגדל",
      "tap": "הקישו על המגדל כדי לדבר",
      "ask": "שאלו את המגדל",
      "close": "סגירה",
      "done": "[שורה כשכל השאלות נענו]"
    }
  }
};

export default { tracks, tower };

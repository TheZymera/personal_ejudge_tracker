/* ПАРАЛЛЕЛИ И ДОП. КОНТЕСТЫ: C сам. -> C -> B' -> B -> A' -> A */
const PARALLELS = [
  {
    id: "c_fall_2026_sam",
    label: "C сам.",
    fullName: "Параллель C (сам.)",
    tracks: [
      {
        id: "c_fall_2026_sam",
        title: "Основной курс",
        standingsUrl: "https://algocode.ru/standings/c_fall_2026_sam/",
        jsonUrl: "https://algocode.ru/standings_data/c_fall_2026_sam",
        baseContestId: null
      }
    ]
  },
  {
    id: "c_fall_2026",
    label: "C",
    fullName: "Параллель C",
    tracks: [
      {
        id: "c_fall_2026",
        title: "Основной курс",
        standingsUrl: "https://algocode.ru/standings/c_fall_2026/",
        jsonUrl: "https://algocode.ru/standings_data/c_fall_2026",
        baseContestId: null
      }
    ]
  },
  {
    id: "bp_2026",
    label: "B'",
    fullName: "Параллель B'",
    tracks: [
      {
        id: "bp_2026",
        title: "Основной курс",
        standingsUrl: "https://algocode.ru/standings/bp_2026/",
        jsonUrl: "https://algocode.ru/standings_data/bp_2026",
        baseContestId: null
      }
    ]
  },
  {
    id: "b_fall_2026",
    label: "B",
    fullName: "Параллель B",
    tracks: [
      {
        id: "b_fall_2026",
        title: "Основной курс",
        standingsUrl: "https://algocode.ru/standings/b_fall_2026/",
        jsonUrl: "https://algocode.ru/standings_data/b_fall_2026",
        baseContestId: 83001
      },
      {
        id: "region2026",
        title: "Дистур к региону",
        standingsUrl: "https://algocode.ru/standings/region2026/",
        jsonUrl: "https://algocode.ru/standings_data/region2026",
        baseContestId: null
      }
    ]
  },
  {
    id: "ap_2026_fall",
    label: "A'",
    fullName: "Параллель A'",
    tracks: [
      {
        id: "ap_2026_fall",
        title: "Основной курс",
        standingsUrl: "https://algocode.ru/standings/ap_2026_fall/",
        jsonUrl: "https://algocode.ru/standings_data/ap_2026_fall",
        baseContestId: null
      },
      {
        id: "ap_distur_2026_fall",
        title: "Дистуры",
        standingsUrl: "https://algocode.ru/standings/ap_distur_2026_fall/",
        jsonUrl: "https://algocode.ru/standings_data/ap_distur_2026_fall",
        baseContestId: null
      },
      {
        id: "ap_short_2026_fall",
        title: "Короткие туры",
        standingsUrl: "https://algocode.ru/standings/ap_short_2026_fall/",
        jsonUrl: "https://algocode.ru/standings_data/ap_short_2026_fall",
        baseContestId: null
      },
      {
        id: "ap_2026_grob",
        title: "Гробы",
        standingsUrl: "https://algocode.ru/standings/ap_2026_grob/",
        jsonUrl: "https://algocode.ru/standings_data/ap_2026_grob",
        baseContestId: null
      }
    ]
  },
  {
    id: "a_2026",
    label: "A",
    fullName: "Параллель A",
    tracks: [
      {
        id: "a_2026",
        title: "Основной курс",
        standingsUrl: "https://algocode.ru/standings/a_2026/",
        jsonUrl: "https://algocode.ru/standings_data/a_2026",
        baseContestId: null
      },
      {
        id: "a_distur_2026",
        title: "Дистуры",
        standingsUrl: "https://algocode.ru/standings/a_distur_2026/",
        jsonUrl: "https://algocode.ru/standings_data/a_distur_2026",
        baseContestId: null
      }
    ]
  }
];

const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbzCirmTGsQQBQXv69gzcHG9nfoubVgkgnpPCzAYIWGJi84IlYO77Sih-9GntgsgbtcU/exec";
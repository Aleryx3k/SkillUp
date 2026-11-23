"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/api/publicApi.ts
var publicApi_exports = {};
__export(publicApi_exports, {
  DEMO_CERTIFICATE: () => DEMO_CERTIFICATE,
  FALLBACK_CONTACTS: () => FALLBACK_CONTACTS,
  FALLBACK_COURSES: () => FALLBACK_COURSES,
  FALLBACK_REVIEWS: () => FALLBACK_REVIEWS,
  coverFallbackDataUrl: () => coverFallbackDataUrl,
  default: () => publicApi_default,
  fetchCaptcha: () => fetchCaptcha,
  fetchContacts: () => fetchContacts,
  fetchCourseById: () => fetchCourseById,
  fetchCourses: () => fetchCourses,
  fetchFeaturedReview: () => fetchFeaturedReview,
  fetchReviews: () => fetchReviews,
  generateOfflineCaptcha: () => generateOfflineCaptcha,
  pickCover: () => pickCover,
  publicApi: () => publicApi,
  submitApplication: () => submitApplication,
  verifyCertificate: () => verifyCertificate,
  verifyOfflineCaptcha: () => verifyOfflineCaptcha
});
module.exports = __toCommonJS(publicApi_exports);

// src/data/fallback.ts
var FALLBACK_COURSES = [
  {
    id: "demo-python",
    title: "Python \u0434\u043B\u044F \u043D\u0430\u0447\u0438\u043D\u0430\u044E\u0449\u0438\u0445",
    track: 0,
    description: "\u041F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0435, \u0446\u0438\u043A\u043B\u044B, \u0444\u0443\u043D\u043A\u0446\u0438\u0438 \u0438 \u0444\u0430\u0439\u043B\u044B \u043D\u0430 \u043F\u0440\u0430\u043A\u0442\u0438\u043A\u0435. \u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0437\u0430\u0446\u0438\u044F \u0440\u0443\u0442\u0438\u043D\u044B \u0438 \u0441\u043E\u0437\u0434\u0430\u043D\u0438\u0435 \u043A\u043E\u043D\u0441\u043E\u043B\u044C\u043D\u044B\u0445 \u0443\u0442\u0438\u043B\u0438\u0442.",
    modulesCount: 2,
    lessonsCount: 4,
    studentsCount: 240,
    rating: {
      count: 34,
      average: 4.9
    },
    teacher: {
      id: "teacher-1",
      fullName: "\u0418\u0432\u0430\u043D \u041F\u0440\u0435\u043F\u043E\u0434\u0430\u0432\u0430\u0442\u0435\u043B\u044C",
      bio: "Senior Python Developer, 8 \u043B\u0435\u0442 \u0432 \u0440\u0430\u0437\u0440\u0430\u0431\u043E\u0442\u043A\u0435 \u0438 \u043E\u0431\u0443\u0447\u0435\u043D\u0438\u0438 \u043D\u0430\u0447\u0438\u043D\u0430\u044E\u0449\u0438\u0445 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u043E\u0432."
    },
    createdAt: "2026-09-01T10:00:00Z",
    modules: [
      {
        id: "mod-py-1",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 1. \u041E\u0441\u043D\u043E\u0432\u044B \u0441\u0438\u043D\u0442\u0430\u043A\u0441\u0438\u0441\u0430",
        orderNum: 1,
        lessons: [
          { id: "les-py-1", title: "\u041F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0435, \u0442\u0438\u043F\u044B \u0434\u0430\u043D\u043D\u044B\u0445 \u0438 \u0432\u0432\u043E\u0434/\u0432\u044B\u0432\u043E\u0434", duration: "24:10", orderNum: 1 },
          { id: "les-py-2", title: "\u0412\u0435\u0442\u0432\u043B\u0435\u043D\u0438\u044F if/elif/else \u0438 \u0446\u0438\u043A\u043B\u044B for/while", duration: "31:45", orderNum: 2 }
        ]
      },
      {
        id: "mod-py-2",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 2. \u0424\u0443\u043D\u043A\u0446\u0438\u0438 \u0438 \u0440\u0430\u0431\u043E\u0442\u0430 \u0441 \u0444\u0430\u0439\u043B\u0430\u043C\u0438",
        orderNum: 2,
        lessons: [
          { id: "les-py-3", title: "\u041E\u0431\u044A\u044F\u0432\u043B\u0435\u043D\u0438\u0435 \u0444\u0443\u043D\u043A\u0446\u0438\u0439, \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u0438 return", duration: "28:20", orderNum: 3 },
          { id: "les-py-4", title: "\u0421\u043F\u0438\u0441\u043A\u0438, \u0441\u043B\u043E\u0432\u0430\u0440\u0438 \u0438 \u043C\u0435\u043D\u0435\u0434\u0436\u0435\u0440 \u043A\u043E\u043D\u0442\u0435\u043A\u0441\u0442\u0430 with open()", duration: "35:02", orderNum: 4 }
        ]
      }
    ],
    reviews: [
      {
        id: "rev-py-1",
        rating: 5,
        text: "\u041E\u0442\u043B\u0438\u0447\u043D\u044B\u0439 \u043A\u0443\u0440\u0441 \u0434\u043B\u044F \u0441\u0442\u0430\u0440\u0442\u0430! \u041D\u0438\u043A\u0430\u043A\u043E\u0439 \u043D\u0443\u0434\u043D\u043E\u0439 \u0442\u0435\u043E\u0440\u0438\u0438: \u043F\u0438\u0448\u0435\u0448\u044C \u043A\u043E\u0434 \u043F\u0440\u044F\u043C\u043E \u0432 \u0442\u0440\u0435\u043D\u0430\u0436\u0451\u0440\u0435, \u0430 \u043D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u043A \u0440\u0430\u0437\u0431\u0438\u0440\u0430\u0435\u0442 \u0447\u0430\u0441\u0442\u044B\u0435 \u043E\u0448\u0438\u0431\u043A\u0438.",
        author: "\u0414\u043C\u0438\u0442\u0440\u0438\u0439 \u0421.",
        createdAt: "2026-10-18T14:20:00Z"
      }
    ]
  },
  {
    id: "demo-figma",
    title: "UI/UX \u0438 Figma",
    track: 1,
    description: "\u041A\u043E\u043C\u043F\u043E\u0437\u0438\u0446\u0438\u044F, WCAG-\u043A\u043E\u043D\u0442\u0440\u0430\u0441\u0442, \u0430\u0434\u0430\u043F\u0442\u0438\u0432\u043D\u044B\u0435 \u0441\u0435\u0442\u043A\u0438, Auto Layout, \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u043A\u043E\u043C\u043F\u043E\u043D\u0435\u043D\u0442\u043E\u0432 \u0438 \u0438\u043D\u0442\u0435\u0440\u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u044B.",
    modulesCount: 2,
    lessonsCount: 3,
    studentsCount: 185,
    rating: {
      count: 28,
      average: 4.9
    },
    teacher: {
      id: "teacher-2",
      fullName: "\u0415\u043B\u0435\u043D\u0430 \u041C\u0438\u0440\u043E\u043D\u043E\u0432\u0430",
      bio: "Lead Product Designer, \u0430\u0432\u0442\u043E\u0440 \u0434\u0438\u0437\u0430\u0439\u043D-\u0441\u0438\u0441\u0442\u0435\u043C \u0438 \u043F\u0440\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0445 \u043A\u0443\u0440\u0441\u043E\u0432 \u043F\u043E \u0432\u0435\u0431-\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0441\u0442\u0438."
    },
    createdAt: "2026-09-05T12:00:00Z",
    modules: [
      {
        id: "mod-fg-1",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 1. \u0412\u0438\u0437\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u044F\u0437\u044B\u043A \u0438 \u043F\u0440\u0430\u0432\u0438\u043B\u0430 \u0432\u043E\u0441\u043F\u0440\u0438\u044F\u0442\u0438\u044F",
        orderNum: 1,
        lessons: [
          { id: "les-fg-1", title: "\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u044B \u043A\u043E\u043C\u043F\u043E\u0437\u0438\u0446\u0438\u0438, \u0438\u0435\u0440\u0430\u0440\u0445\u0438\u044F \u0438 8pt \u0441\u0435\u0442\u043A\u0430", duration: "19:30", orderNum: 1 },
          { id: "les-fg-2", title: "\u0426\u0432\u0435\u0442, \u0442\u0438\u043F\u043E\u0433\u0440\u0430\u0444\u0438\u043A\u0430 \u0438 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442 \u043A\u043E\u043D\u0442\u0440\u0430\u0441\u0442\u0430 WCAG AA (4.5:1)", duration: "26:15", orderNum: 2 }
        ]
      },
      {
        id: "mod-fg-2",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 2. \u0418\u043D\u0442\u0435\u0440\u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u044B \u0432 Figma",
        orderNum: 2,
        lessons: [
          { id: "les-fg-3", title: "Auto Layout, \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u0430 \u043A\u043E\u043C\u043F\u043E\u043D\u0435\u043D\u0442\u043E\u0432 \u0438 \u043C\u0438\u043A\u0440\u043E\u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 Smart Animate", duration: "41:00", orderNum: 3 }
        ]
      }
    ],
    reviews: [
      {
        id: "rev-fg-1",
        rating: 5,
        text: "\u041E\u0447\u0435\u043D\u044C \u0441\u0438\u043B\u044C\u043D\u044B\u0439 \u0431\u043B\u043E\u043A \u043F\u043E Auto Layout \u0438 WCAG-\u043A\u043E\u043D\u0442\u0440\u0430\u0441\u0442\u0443. \u0421\u0440\u0430\u0437\u0443 \u043F\u0440\u0438\u043C\u0435\u043D\u0438\u043B\u0430 \u043D\u0430 \u0440\u0430\u0431\u043E\u0442\u0435, \u043C\u0430\u043A\u0435\u0442\u044B \u0441\u0442\u0430\u043B\u0438 \u0432 \u0440\u0430\u0437\u044B \u0430\u043A\u043A\u0443\u0440\u0430\u0442\u043D\u0435\u0435!",
        author: "\u0421\u043E\u0444\u0438\u044F \u0412.",
        createdAt: "2026-10-22T09:15:00Z"
      }
    ]
  },
  {
    id: "demo-sql",
    title: "SQL \u0438 \u0431\u0430\u0437\u044B \u0434\u0430\u043D\u043D\u044B\u0445",
    track: 0,
    description: "\u0420\u0435\u043B\u044F\u0446\u0438\u043E\u043D\u043D\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C, \u0432\u044B\u0431\u043E\u0440\u043A\u0438, \u0444\u0438\u043B\u044C\u0442\u0440\u0430\u0446\u0438\u044F, JOIN-\u0437\u0430\u043F\u0440\u043E\u0441\u044B, \u0433\u0440\u0443\u043F\u043F\u0438\u0440\u043E\u0432\u043A\u0430 GROUP BY, \u0430\u0433\u0440\u0435\u0433\u0430\u0446\u0438\u0438 \u0438 \u043E\u0441\u043D\u043E\u0432\u044B \u0438\u043D\u0434\u0435\u043A\u0441\u043E\u0432.",
    modulesCount: 2,
    lessonsCount: 4,
    studentsCount: 210,
    rating: {
      count: 25,
      average: 4.8
    },
    teacher: {
      id: "teacher-3",
      fullName: "\u0410\u043D\u0442\u043E\u043D \u0421\u043E\u043A\u043E\u043B\u043E\u0432",
      bio: "Database Architect, \u044D\u043A\u0441\u043F\u0435\u0440\u0442 \u043F\u043E \u0430\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u0443\u0440\u0435 \u0438 \u043E\u043F\u0442\u0438\u043C\u0438\u0437\u0430\u0446\u0438\u0438 \u0441\u043B\u043E\u0436\u043D\u044B\u0445 \u0437\u0430\u043F\u0440\u043E\u0441\u043E\u0432 PostgreSQL."
    },
    createdAt: "2026-09-10T11:00:00Z",
    modules: [
      {
        id: "mod-sql-1",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 1. \u041E\u0441\u043D\u043E\u0432\u044B SQL-\u0437\u0430\u043F\u0440\u043E\u0441\u043E\u0432",
        orderNum: 1,
        lessons: [
          { id: "les-sql-1", title: "\u0422\u0430\u0431\u043B\u0438\u0446\u044B, \u0442\u0438\u043F\u044B \u0434\u0430\u043D\u043D\u044B\u0445, SELECT, WHERE \u0438 ORDER BY", duration: "22:15", orderNum: 1 },
          { id: "les-sql-2", title: "\u0410\u0433\u0440\u0435\u0433\u0430\u0442\u043D\u044B\u0435 \u0444\u0443\u043D\u043A\u0446\u0438\u0438 COUNT, SUM, AVG \u0438 GROUP BY / HAVING", duration: "27:40", orderNum: 2 }
        ]
      },
      {
        id: "mod-sql-2",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 2. \u0421\u0432\u044F\u0437\u0438 \u043C\u0435\u0436\u0434\u0443 \u0442\u0430\u0431\u043B\u0438\u0446\u0430\u043C\u0438",
        orderNum: 2,
        lessons: [
          { id: "les-sql-3", title: "\u0421\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u044F \u0442\u0430\u0431\u043B\u0438\u0446: INNER, LEFT \u0438 FULL OUTER JOIN", duration: "33:10", orderNum: 3 },
          { id: "les-sql-4", title: "\u041F\u043E\u0434\u0437\u0430\u043F\u0440\u043E\u0441\u044B, \u0442\u0440\u0430\u043D\u0437\u0430\u043A\u0446\u0438\u0438 \u0438 \u043E\u043F\u0442\u0438\u043C\u0438\u0437\u0430\u0446\u0438\u044F \u0447\u0435\u0440\u0435\u0437 \u0438\u043D\u0434\u0435\u043A\u0441\u044B", duration: "30:50", orderNum: 4 }
        ]
      }
    ],
    reviews: [
      {
        id: "rev-sql-1",
        rating: 5,
        text: "\u041D\u0430\u043A\u043E\u043D\u0435\u0446-\u0442\u043E \u043A\u0440\u0438\u0441\u0442\u0430\u043B\u044C\u043D\u043E \u043F\u043E\u043D\u044F\u043B \u0440\u0430\u0437\u043D\u0438\u0446\u0443 \u043C\u0435\u0436\u0434\u0443 INNER \u0438 LEFT JOIN. \u041B\u0430\u0431\u043E\u0440\u0430\u0442\u043E\u0440\u043D\u044B\u0435 \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0437\u0430\u0441\u0442\u0430\u0432\u043B\u044F\u044E\u0442 \u043F\u043E\u0434\u0443\u043C\u0430\u0442\u044C \u0433\u043E\u043B\u043E\u0432\u043E\u0439.",
        author: "\u0418\u0433\u043E\u0440\u044C \u041F.",
        createdAt: "2026-10-25T16:45:00Z"
      }
    ]
  },
  {
    id: "demo-js",
    title: "JavaScript \u0438 React",
    track: 0,
    description: "\u0421\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0439 JavaScript (ES6+), \u0444\u0443\u043D\u043A\u0446\u0438\u0438, \u043F\u0440\u043E\u043C\u0438\u0441\u044B, React-\u043A\u043E\u043C\u043F\u043E\u043D\u0435\u043D\u0442\u044B, \u0445\u0443\u043A\u0438 useState/useEffect \u0438 \u0440\u0430\u0431\u043E\u0442\u0430 \u0441 REST API.",
    modulesCount: 2,
    lessonsCount: 3,
    studentsCount: 295,
    rating: {
      count: 42,
      average: 5
    },
    teacher: {
      id: "teacher-4",
      fullName: "\u0414\u043C\u0438\u0442\u0440\u0438\u0439 \u041A\u0430\u0440\u043F\u043E\u0432",
      bio: "Frontend Team Lead, \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043F\u043E \u0430\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u0443\u0440\u0435 React-\u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0439 \u0438 \u0434\u0438\u0437\u0430\u0439\u043D-\u0441\u0438\u0441\u0442\u0435\u043C\u0430\u043C."
    },
    createdAt: "2026-09-12T15:00:00Z",
    modules: [
      {
        id: "mod-js-1",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 1. \u0421\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0439 JavaScript",
        orderNum: 1,
        lessons: [
          { id: "les-js-1", title: "\u0421\u0438\u043D\u0442\u0430\u043A\u0441\u0438\u0441 ES6+, \u0434\u0435\u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0438\u0437\u0430\u0446\u0438\u044F, \u0437\u0430\u043C\u044B\u043A\u0430\u043D\u0438\u044F \u0438 Async/Await", duration: "33:20", orderNum: 1 }
        ]
      },
      {
        id: "mod-js-2",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 2. \u0420\u0430\u0437\u0440\u0430\u0431\u043E\u0442\u043A\u0430 \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u043E\u0432 \u043D\u0430 React",
        orderNum: 2,
        lessons: [
          { id: "les-js-2", title: "\u041A\u043E\u043C\u043F\u043E\u043D\u0435\u043D\u0442\u044B, JSX, props, \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0438 \u0441\u043E\u0431\u044B\u0442\u0438\u044F", duration: "29:40", orderNum: 2 },
          { id: "les-js-3", title: "\u0425\u0443\u043A\u0438 useEffect, useMemo, \u043A\u0430\u0441\u0442\u043E\u043C\u043D\u044B\u0435 \u0445\u0443\u043A\u0438 \u0438 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u0434\u0430\u043D\u043D\u044B\u0445", duration: "38:15", orderNum: 3 }
        ]
      }
    ],
    reviews: [
      {
        id: "rev-js-1",
        rating: 5,
        text: "\u041F\u043E\u0441\u043B\u0435 \u0442\u0440\u0435\u043D\u0430\u0436\u0451\u0440\u043E\u0432 \u043A\u043E\u0434\u0430 \u0438 \u0436\u0438\u0432\u043E\u0433\u043E \u0440\u0430\u0437\u0431\u043E\u0440\u0430 \u0441 \u043D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u043A\u043E\u043C \u0441\u043E\u0431\u0440\u0430\u043B\u0430 \u043F\u0435\u0440\u0432\u044B\u0439 \u043F\u0440\u043E\u0435\u043A\u0442 \u043D\u0430 React.",
        author: "\u0410\u043D\u043D\u0430 \u041A.",
        createdAt: "2026-10-29T11:00:00Z"
      }
    ]
  },
  {
    id: "demo-git",
    title: "Git \u0438 \u043A\u043E\u043C\u0430\u043D\u0434\u043D\u0430\u044F \u0440\u0430\u0437\u0440\u0430\u0431\u043E\u0442\u043A\u0430",
    track: 0,
    description: "\u0412\u0435\u0442\u043A\u0438, \u043A\u043E\u043C\u043C\u0438\u0442\u044B, \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435 merge-\u043A\u043E\u043D\u0444\u043B\u0438\u043A\u0442\u043E\u0432, Pull Requests, GitHub \u0438 \u043F\u0440\u0430\u0432\u0438\u043B\u0430 \u0432\u0435\u0434\u0435\u043D\u0438\u044F \u043E\u043F\u0440\u044F\u0442\u043D\u043E\u0433\u043E \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u044F.",
    modulesCount: 2,
    lessonsCount: 3,
    studentsCount: 170,
    rating: {
      count: 19,
      average: 4.8
    },
    teacher: {
      id: "teacher-1",
      fullName: "\u0418\u0432\u0430\u043D \u041F\u0440\u0435\u043F\u043E\u0434\u0430\u0432\u0430\u0442\u0435\u043B\u044C",
      bio: "Senior Python Developer, 8 \u043B\u0435\u0442 \u0432 \u0440\u0430\u0437\u0440\u0430\u0431\u043E\u0442\u043A\u0435 \u0438 \u043E\u0431\u0443\u0447\u0435\u043D\u0438\u0438 \u043D\u0430\u0447\u0438\u043D\u0430\u044E\u0449\u0438\u0445 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u043E\u0432."
    },
    createdAt: "2026-09-15T09:30:00Z",
    modules: [
      {
        id: "mod-git-1",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 1. \u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0440\u043E\u043B\u044C \u0432\u0435\u0440\u0441\u0438\u0439",
        orderNum: 1,
        lessons: [
          { id: "les-git-1", title: "\u0418\u043D\u0438\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u044F, \u043A\u043E\u043C\u043C\u0438\u0442\u044B, diff \u0438 log", duration: "21:00", orderNum: 1 },
          { id: "les-git-2", title: "\u0412\u0435\u0442\u043A\u0438, \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 checkout/switch \u0438 \u0441\u043B\u0438\u044F\u043D\u0438\u0435 merge", duration: "25:30", orderNum: 2 }
        ]
      },
      {
        id: "mod-git-2",
        title: "\u041C\u043E\u0434\u0443\u043B\u044C 2. \u041A\u043E\u043C\u0430\u043D\u0434\u043D\u044B\u0435 \u043F\u0440\u043E\u0446\u0435\u0441\u0441\u044B \u0438 GitHub",
        orderNum: 2,
        lessons: [
          { id: "les-git-3", title: "Remote-\u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u0438, \u0441\u043E\u0437\u0434\u0430\u043D\u0438\u0435 PR, \u0440\u0435\u0432\u044C\u044E \u0438 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u043A\u043E\u043D\u0444\u043B\u0438\u043A\u0442\u043E\u0432", duration: "32:10", orderNum: 3 }
        ]
      }
    ],
    reviews: [
      {
        id: "rev-git-1",
        rating: 5,
        text: "\u041A\u043E\u0440\u043E\u0442\u043A\u043E, \u043D\u0430\u0433\u043B\u044F\u0434\u043D\u043E \u0438 \u0431\u0435\u0437 \u043B\u0438\u0448\u043D\u0435\u0439 \u0432\u043E\u0434\u044B. \u0418\u043D\u0442\u0435\u0440\u0430\u043A\u0442\u0438\u0432\u043D\u0430\u044F \u043F\u0440\u0430\u043A\u0442\u0438\u043A\u0430 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u044F \u043A\u043E\u043D\u0444\u043B\u0438\u043A\u0442\u043E\u0432 \u2014 \u0442\u043E \u0447\u0442\u043E \u043D\u0443\u0436\u043D\u043E \u043F\u0435\u0440\u0435\u0434 \u043A\u043E\u043C\u0430\u043D\u0434\u043D\u044B\u043C \u043F\u0440\u043E\u0435\u043A\u0442\u043E\u043C!",
        author: "\u0410\u0440\u0442\u0435\u043C \u0414.",
        createdAt: "2026-11-01T17:30:00Z"
      }
    ]
  }
];
var FALLBACK_REVIEWS = [
  {
    id: "rev-1",
    rating: 5,
    text: "\u041F\u043E\u0441\u043B\u0435 \u0442\u0440\u0435\u043D\u0430\u0436\u0451\u0440\u043E\u0432 \u043A\u043E\u0434\u0430 \u0438 \u0436\u0438\u0432\u043E\u0433\u043E \u0440\u0430\u0437\u0431\u043E\u0440\u0430 \u0441 \u043D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u043A\u043E\u043C \u0441\u043E\u0431\u0440\u0430\u043B\u0430 \u043F\u0435\u0440\u0432\u044B\u0439 \u043F\u0440\u043E\u0435\u043A\u0442 \u043D\u0430 React.",
    author: "\u0410\u043D\u043D\u0430 \u041A.",
    course: { id: "demo-js", title: "JavaScript \u0438 React" },
    createdAt: "2026-10-29"
  },
  {
    id: "rev-2",
    rating: 5,
    text: "\u0418\u043D\u0442\u0435\u0440\u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u0442\u0435\u0441\u0442\u044B \u0438 \u043C\u0433\u043D\u043E\u0432\u0435\u043D\u043D\u0430\u044F \u043E\u0431\u0440\u0430\u0442\u043D\u0430\u044F \u0441\u0432\u044F\u0437\u044C \u044D\u043A\u043E\u043D\u043E\u043C\u044F\u0442 \u043D\u0435\u0434\u0435\u043B\u0438 \u0431\u043B\u0443\u0436\u0434\u0430\u043D\u0438\u0439 \u043F\u043E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430\u0446\u0438\u0438. \u041F\u043E\u043B\u0443\u0447\u0438\u043B \u043E\u0444\u0444\u0435\u0440 \u0447\u0435\u0440\u0435\u0437 2 \u043C\u0435\u0441\u044F\u0446\u0430!",
    author: "\u041C\u0438\u0445\u0430\u0438\u043B \u0422.",
    course: { id: "demo-python", title: "Python \u0434\u043B\u044F \u043D\u0430\u0447\u0438\u043D\u0430\u044E\u0449\u0438\u0445" },
    createdAt: "2026-11-05"
  },
  {
    id: "rev-3",
    rating: 5,
    text: "\u041E\u0447\u0435\u043D\u044C \u0441\u0438\u043B\u044C\u043D\u044B\u0439 \u0431\u043B\u043E\u043A \u043F\u043E Figma \u0438 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0441\u0442\u0438 (WCAG). \u0414\u0438\u043F\u043B\u043E\u043C \u0441 \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u043C\u044B\u043C QR-\u043A\u043E\u0434\u043E\u043C \u0441\u0440\u0430\u0437\u0443 \u0434\u043E\u0431\u0430\u0432\u0438\u043B\u0430 \u0432 \u043F\u043E\u0440\u0442\u0444\u043E\u043B\u0438\u043E.",
    author: "\u0421\u043E\u0444\u0438\u044F \u0412.",
    course: { id: "demo-figma", title: "UI/UX \u0438 Figma" },
    createdAt: "2026-11-12"
  }
];
var FALLBACK_CONTACTS = {
  name: "\u041E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0446\u0435\u043D\u0442\u0440 \xABSkillUp\xBB",
  email: "info@skillup.ru",
  phone: "+7 (000) 000-00-00",
  address: "\u041C\u043E\u0441\u043A\u0432\u0430, \u0443\u043B. \u0426\u0438\u0444\u0440\u043E\u0432\u0430\u044F, \u0434. 42 (\u043E\u043D\u043B\u0430\u0439\u043D-\u043A\u0430\u043C\u043F\u0443\u0441)",
  hours: "\u041F\u043D\u2013\u041F\u0442, 10:00\u201319:00 (\u041C\u0421\u041A)"
};
var DEMO_CERTIFICATE = {
  valid: true,
  student: "\u041C\u0430\u0440\u0438\u044F \u0421\u0442\u0443\u0434\u0435\u043D\u0442\u043E\u0432\u0430",
  course: "Python \u0434\u043B\u044F \u043D\u0430\u0447\u0438\u043D\u0430\u044E\u0449\u0438\u0445",
  issuedAt: "2026-10-15 14:30"
};
function generateOfflineCaptcha() {
  const a = Math.floor(Math.random() * 16) + 3;
  const b = Math.floor(Math.random() * 8) + 2;
  const opType = Math.floor(Math.random() * 3);
  let text = "";
  let answer = 0;
  switch (opType) {
    case 0:
      text = `${a} + ${b}`;
      answer = a + b;
      break;
    case 1:
      text = `${a} \u2212 ${b}`;
      answer = a - b;
      break;
    default:
      text = `${b} \xD7 ${a}`;
      answer = b * a;
      break;
  }
  const nonce = Math.random().toString(36).substring(2, 10);
  const exp = Date.now() + 5 * 60 * 1e3;
  const encoded = btoa(String(answer));
  const token = `demo.${nonce}.${exp}.${encoded}`;
  return {
    token,
    question: `\u0421\u043A\u043E\u043B\u044C\u043A\u043E \u0431\u0443\u0434\u0435\u0442 ${text}?`
  };
}
function verifyOfflineCaptcha(answer, token) {
  if (!token || answer === void 0 || answer === null) {
    return false;
  }
  const cleanAns = String(answer).trim();
  if (!cleanAns) {
    return false;
  }
  if (token.startsWith("demo.")) {
    const parts = token.split(".");
    if (parts.length >= 4) {
      const exp = Number(parts[2]);
      if (Number.isFinite(exp) && Date.now() > exp) {
        return false;
      }
      try {
        const expected = atob(parts[3]);
        return cleanAns === expected;
      } catch {
        return false;
      }
    }
  }
  return /^-?\d+$/.test(cleanAns);
}
function coverFallbackDataUrl(course) {
  const isDesign = Number(course?.track) === 1;
  const c1 = isDesign ? "%232F4BFF" : "%2314152E";
  const c2 = isDesign ? "%237A5CFF" : "%232F4BFF";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="450" fill="url(%23g)"/><circle cx="650" cy="110" r="120" fill="%23FFE45C" opacity=".88"/><rect x="96" y="128" width="280" height="18" rx="9" fill="%23FFFFFF" opacity=".82"/><rect x="96" y="164" width="210" height="12" rx="6" fill="%23FFFFFF" opacity=".45"/><rect x="96" y="214" width="130" height="38" rx="19" fill="%23FFE45C"/></svg>`;
  return "data:image/svg+xml;charset=utf-8," + svg;
}
function pickCover(course) {
  const t = String(course?.title || "").toLowerCase();
  if (t.includes("figma") || t.includes("ux") || Number(course?.track) === 1) {
    return "img/cover-figma.svg";
  }
  if (t.includes("git")) {
    return "img/cover-git.svg";
  }
  if (t.includes("sql")) {
    return "img/cover-sql.svg";
  }
  return "img/cover-default.svg";
}

// src/api/publicApi.ts
var import_meta = {};
var API_BASE = typeof import_meta !== "undefined" && import_meta.env?.VITE_API_URL || "";
function isStaticOrFileProtocol() {
  if (typeof window === "undefined") return false;
  return window.location.protocol === "file:";
}
async function safeFetch(endpoint, options, timeoutMs = 3e3) {
  if (isStaticOrFileProtocol()) {
    return { ok: false, error: "Offline / file protocol" };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `${API_BASE}${endpoint}`;
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...options?.headers || {}
      }
    });
    clearTimeout(timer);
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return { ok: false, status: res.status, error: `Invalid content-type: ${contentType}` };
    }
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: json,
        error: json?.error || `HTTP error ${res.status}`
      };
    }
    return { ok: true, status: res.status, data: json };
  } catch (err) {
    clearTimeout(timer);
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg };
  }
}
async function fetchCourses(search) {
  const query = search ? `?search=${encodeURIComponent(search.trim())}` : "";
  const result = await safeFetch(`/v1/public/courses${query}`);
  if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
    return result.data;
  }
  let list = FALLBACK_COURSES;
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (c) => (c.title || "").toLowerCase().includes(q) || (c.description || "").toLowerCase().includes(q)
    );
  }
  return list;
}
async function fetchCourseById(id) {
  if (!id) return null;
  const result = await safeFetch(`/v1/public/courses/${encodeURIComponent(id)}`);
  if (result.ok && result.data && result.data.id) {
    return result.data;
  }
  const cleanId = id.trim().toLowerCase();
  const found = FALLBACK_COURSES.find(
    (c) => c.id.toLowerCase() === cleanId || cleanId.includes(c.id.replace("demo-", ""))
  );
  return found || null;
}
async function fetchFeaturedReview() {
  const result = await safeFetch("/v1/public/reviews?limit=1");
  if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
    return result.data[0];
  }
  return FALLBACK_REVIEWS[0] || null;
}
async function fetchReviews(limit = 10) {
  const result = await safeFetch(`/v1/public/reviews?limit=${Math.max(1, limit)}`);
  if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
    return result.data;
  }
  return FALLBACK_REVIEWS.slice(0, limit);
}
async function fetchContacts() {
  const result = await safeFetch("/v1/public/contacts");
  if (result.ok && result.data && result.data.email) {
    return result.data;
  }
  return FALLBACK_CONTACTS;
}
async function fetchCaptcha() {
  const result = await safeFetch("/v1/public/captcha");
  if (result.ok && result.data && result.data.token && result.data.question) {
    return result.data;
  }
  return generateOfflineCaptcha();
}
async function submitApplication(data) {
  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim();
  const captchaAnswer = String(data.captchaAnswer ?? "").trim();
  if (!name) {
    return { ok: false, error: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0432\u0430\u0448\u0435 \u0438\u043C\u044F" };
  }
  if (!email || !email.includes("@")) {
    return { ok: false, error: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 email \u0430\u0434\u0440\u0435\u0441" };
  }
  if (!captchaAnswer) {
    return { ok: false, error: "\u0420\u0435\u0448\u0438\u0442\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u043E\u0447\u043D\u044B\u0439 \u043F\u0440\u0438\u043C\u0435\u0440" };
  }
  if (data.captchaToken.startsWith("demo.") || data.captchaToken === "demo") {
    const isCorrect = verifyOfflineCaptcha(captchaAnswer, data.captchaToken);
    if (!isCorrect) {
      return { ok: false, error: "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043E\u0442\u0432\u0435\u0442 \u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043E\u0447\u043D\u044B\u0439 \u0432\u043E\u043F\u0440\u043E\u0441" };
    }
    return {
      ok: true,
      message: "\u0414\u0435\u043C\u043E-\u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043F\u0440\u043E\u0439\u0434\u0435\u043D\u0430! \u0417\u0430\u044F\u0432\u043A\u0430 \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E."
    };
  }
  const result = await safeFetch("/v1/public/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (result.ok && result.data?.ok) {
    return {
      ok: true,
      message: "\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430! \u041C\u044B \u0441\u0432\u044F\u0436\u0435\u043C\u0441\u044F \u0441 \u0432\u0430\u043C\u0438 \u0432 \u0442\u0435\u0447\u0435\u043D\u0438\u0435 \u0440\u0430\u0431\u043E\u0447\u0435\u0433\u043E \u0434\u043D\u044F."
    };
  }
  if (result.status && result.status < 500 && result.data?.error) {
    return { ok: false, error: result.data.error };
  }
  if (verifyOfflineCaptcha(captchaAnswer, data.captchaToken) || /^-?\d+$/.test(captchaAnswer)) {
    return {
      ok: true,
      message: "\u0414\u0435\u043C\u043E-\u0440\u0435\u0436\u0438\u043C: \u0441\u0435\u0440\u0432\u0435\u0440 \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D, \u0432\u0430\u0448\u0430 \u0437\u0430\u044F\u0432\u043A\u0430 \u043F\u0440\u0438\u043D\u044F\u0442\u0430 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E."
    };
  }
  return {
    ok: false,
    error: result.error || "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0441\u043E\u0435\u0434\u0438\u043D\u0435\u043D\u0438\u0435 \u0441 \u0441\u0435\u0442\u044C\u044E."
  };
}
async function verifyCertificate(code) {
  const cleanCode = String(code || "").trim();
  if (!cleanCode) {
    return { valid: false, error: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0434 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0441\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u0430" };
  }
  if (cleanCode.toUpperCase() === "SKILLUP-DEMO") {
    return DEMO_CERTIFICATE;
  }
  const result = await safeFetch(
    `/v1/certificates/verify/${encodeURIComponent(cleanCode)}`
  );
  if (result.ok && result.data && result.data.valid) {
    return result.data;
  }
  if (result.status === 404 || result.data && !result.data.valid) {
    return {
      valid: false,
      error: result.data?.error || "\u0421\u0435\u0440\u0442\u0438\u0444\u0438\u043A\u0430\u0442 \u0441 \u0442\u0430\u043A\u0438\u043C \u043A\u043E\u0434\u043E\u043C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D."
    };
  }
  return {
    valid: false,
    error: "\u0421\u0435\u0440\u0432\u0435\u0440 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u0414\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0432\u0432\u0435\u0434\u0438\u0442\u0435 \u0434\u0435\u043C\u043E-\u043A\u043E\u0434 SKILLUP-DEMO."
  };
}
var publicApi = {
  fetchCourses,
  fetchCourseById,
  fetchFeaturedReview,
  fetchReviews,
  fetchContacts,
  fetchCaptcha,
  submitApplication,
  verifyCertificate,
  coverFallbackDataUrl,
  pickCover
};
var publicApi_default = publicApi;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEMO_CERTIFICATE,
  FALLBACK_CONTACTS,
  FALLBACK_COURSES,
  FALLBACK_REVIEWS,
  coverFallbackDataUrl,
  fetchCaptcha,
  fetchContacts,
  fetchCourseById,
  fetchCourses,
  fetchFeaturedReview,
  fetchReviews,
  generateOfflineCaptcha,
  pickCover,
  publicApi,
  submitApplication,
  verifyCertificate,
  verifyOfflineCaptcha
});

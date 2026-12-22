import { requestJson } from "./client";
import type { Stats2018Row, Subject } from "./models";

export const subjectsKey = ["subjects"] as const;
export const stats2018Key = ["stats-2018"] as const;

export const fetchSubjects = () => requestJson<Subject[]>("/api/subjects");
export const fetchStats2018 = () => requestJson<Stats2018Row[]>("/api/stats-2018");

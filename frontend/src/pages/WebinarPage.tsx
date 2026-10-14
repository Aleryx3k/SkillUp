import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, getUser, upload } from "../api";
import { WebinarRoom } from "../components/WebinarRoom";
import WebinarChat from "../components/WebinarChat";

type Join = { token: string; roomName: string; domain: string; isTeacher: boolean };
type Detail = {
  id: string;
  title: string;
  roomName: string;
  isLive: boolean;
  recordingUrl: string | null;
  activeAttendees: number;
  maxAttendees: number;
  canModerate: boolean;
};
type Report = {
  webinar: { title: string; startTime: string; endTime: string };
  summary: {
    invited: number;
    totalParticipants: number;
    attendedCount: number;
    avgDurationSec: number;
    maxDurationSec: number;
    totalHours: number;
  };
  participants: {
    userId: string;
    fullName: string;
    email: string;
    role: string;
    joinedAt: string;
    leftAt: string | null;
    durationSec: number;
    attended: boolean;
  }[];
};

const fmtDur = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} мин ${s} с` : `${s} с`;
};

export default function WebinarPage() {
  const { id } = useParams();
  const user = getUser<{ fullName: string; role: string }>();
  const [join, setJoin] = useState<Join | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [recordingFile, setRecordingFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api<Join>(`/webinars/${id}/token`).then(setJoin).catch((e) => setNotice(e.message));
    api<Detail>(`/webinars/${id}`)
      .then((d) => {
        setDetail(d);
        setIsLive(d.isLive);
      })
      .catch(() => undefined);
  }, [id]);

  // Посещаемость: вход, heartbeat каждые 30 с и выход при уходе со страницы.
  useEffect(() => {
    if (!id) return;
    const beat = () => api(`/webinars/${id}/attendance`, { method: "POST", body: "{}" }).catch(() => undefined);
    const leave = () => api(`/webinars/${id}/attendance/leave`, { method: "POST", body: "{}" }).catch(() => undefined);
    void beat();
    const interval = setInterval(beat, 30_000);
    window.addEventListener("beforeunload", leave);
    return () => {
      clearInterval(interval);
      window.removeEventListener("beforeunload", leave);
      void leave();
    };
  }, [id]);

  if (!join) return <div>{notice || "Подключение к комнате..."}</div>;

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice((cur) => (cur === text ? "" : cur)), 4000);
  };

  const toggleLive = async () => {
    const next = !isLive;
    await api(`/webinars/${id}/live`, { method: "POST", body: JSON.stringify({ isLive: next }) });
    setIsLive(next);
    setDetail((d) => (d ? { ...d, isLive: next } : d));
  };

  const loadReport = async () => {
    try {
      setReport(await api<Report>(`/webinars/${id}/report`));
      setShowReport(true);
    } catch (e) {
      flash((e as Error).message);
    }
  };

  const saveRecording = async () => {
    if (!recordingFile) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", recordingFile);
      const res = await upload<{ recordingUrl: string }>(`/webinars/${id}/recording`, form);
      setDetail((d) => (d ? { ...d, recordingUrl: res.recordingUrl } : d));
      setRecordingFile(null);
      flash("Запись вебинара сохранена");
    } catch (e) {
      flash((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const deleteRecording = async () => {
    setBusy(true);
    try {
      await api(`/webinars/${id}/recording`, { method: "DELETE" });
      setDetail((d) => (d ? { ...d, recordingUrl: null } : d));
      flash("Запись удалена");
    } catch (e) {
      flash((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const moderator = detail?.canModerate ?? join.isTeacher;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div>
          <h1 className="page-title">{detail?.title || "Вебинар"}</h1>
          <p className="text-sm text-slate-500">
            {isLive ? <span className="text-red-600 font-semibold">● в эфире</span> : <span className="text-slate-500">○ не в эфире</span>}
            {detail ? ` · участников: ${detail.activeAttendees}/${detail.maxAttendees}` : ""}
          </p>
          {notice && <p className="text-xs font-semibold text-amber-700 mt-1">{notice}</p>}
        </div>
        <div className="flex gap-2 flex-wrap">
          {moderator && (
            <button className="btn btn-primary" onClick={loadReport}>
              Отчёт о посещаемости
            </button>
          )}
          {moderator && (
            <button
              className={`btn ${isLive ? "btn-dark" : "btn-danger"}`}
              onClick={toggleLive}
            >
              {isLive ? "Завершить эфир" : "Начать эфир"}
            </button>
          )}
        </div>
      </div>

      <section className="card p-4 space-y-3">
        <h2 className="font-bold text-sm">Запись вебинара</h2>
        {detail?.recordingUrl ? (
          <div className="space-y-2">
            <video className="w-full rounded-xl" src={detail.recordingUrl} controls />
            {moderator && (
              <button className="text-xs text-red-600 hover:underline" disabled={busy} onClick={deleteRecording}>
                Удалить запись
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Записи пока нет.</p>
        )}
        {moderator && (
          <div className="flex gap-2 items-center flex-wrap">
            <input
              type="file"
              accept="video/*"
              className="text-xs"
              onChange={(e) => setRecordingFile(e.target.files?.[0] || null)}
            />
            <button
              className="btn btn-dark btn-sm"
              disabled={!recordingFile || busy}
              onClick={saveRecording}
            >
              {busy ? "Загрузка..." : "Загрузить запись"}
            </button>
          </div>
        )}
      </section>

      {showReport && report && (
        <section className="card p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-sm">Посещаемость: {report.webinar.title}</h2>
            <button className="text-xs text-slate-500 hover:underline" onClick={() => setShowReport(false)}>
              Скрыть
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-center">
            <div className="bg-slate-50 rounded-xl p-2">
              <div className="text-lg font-extrabold">{report.summary.invited}</div>
              <div className="text-[11px] text-slate-500">приглашено</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2">
              <div className="text-lg font-extrabold">{report.summary.totalParticipants}</div>
              <div className="text-[11px] text-slate-500">участников</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2">
              <div className="text-lg font-extrabold">{report.summary.attendedCount}</div>
              <div className="text-[11px] text-slate-500">посетили</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2">
              <div className="text-lg font-extrabold">{fmtDur(report.summary.avgDurationSec)}</div>
              <div className="text-[11px] text-slate-500">среднее время</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2">
              <div className="text-lg font-extrabold">{report.summary.totalHours}</div>
              <div className="text-[11px] text-slate-500">часов всего</div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-1">Участник</th>
                  <th>Вошёл</th>
                  <th>Вышел</th>
                  <th>Время</th>
                </tr>
              </thead>
              <tbody>
                {report.participants.map((p) => (
                  <tr key={p.userId} className="border-b last:border-0">
                    <td className="py-1">
                      {p.fullName} <span className="text-slate-500">({p.email})</span>
                    </td>
                    <td>{new Date(p.joinedAt).toLocaleTimeString("ru-RU")}</td>
                    <td>{p.leftAt ? new Date(p.leftAt).toLocaleTimeString("ru-RU") : "—"}</td>
                    <td>{fmtDur(p.durationSec)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {report.participants.length === 0 && (
              <p className="text-xs text-slate-500 mt-2">Пока никто не подключался.</p>
            )}
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <WebinarRoom
            roomName={join.roomName}
            jwtToken={join.token}
            userName={user?.fullName || "Гость"}
            isTeacher={join.isTeacher}
            domain={join.domain}
          />
        </div>
        <WebinarChat
          roomName={join.roomName}
          userName={user?.fullName || "Гость"}
          role={user?.role || "STUDENT"}
          webinarId={id}
        />
      </div>
    </div>
  );
}

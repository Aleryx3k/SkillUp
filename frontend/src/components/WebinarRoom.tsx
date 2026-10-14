import React, { useEffect, useRef } from "react";

declare global {
  interface Window {
    JitsiMeetExternalAPI: any;
  }
}

interface WebinarProps {
  roomName: string;
  jwtToken: string;
  userName: string;
  isTeacher: boolean;
  domain?: string;
}

export const WebinarRoom: React.FC<WebinarProps> = ({ roomName, jwtToken, userName, isTeacher, domain }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !window.JitsiMeetExternalAPI) return;
    const options = {
      roomName,
      width: "100%",
      height: "100%",
      parentNode: containerRef.current,
      jwt: domain === "meet.jit.si" ? undefined : jwtToken || undefined,
      userInfo: { displayName: userName },
      configOverwrite: {
        startWithAudioMuted: !isTeacher,
        startWithVideoMuted: !isTeacher,
        disableDeepLinking: true,
        channelLastN: 20,
        prejoinPageEnabled: false,
      },
      interfaceConfigOverwrite: {
        TOOLBAR_BUTTONS: isTeacher
          ? ["microphone", "camera", "desktop", "raisehand", "chat", "recording", "tileview", "hangup"]
          : ["raisehand", "chat", "tileview", "hangup"],
      },
    };
    const api = new window.JitsiMeetExternalAPI(domain || "meet.jit.si", options);
    return () => api.dispose();
  }, [roomName, jwtToken, isTeacher, userName, domain]);

  return (
    <div className="relative h-[80vh] w-full overflow-hidden rounded-xl bg-slate-100 shadow-pop">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};

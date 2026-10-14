import jwt from "jsonwebtoken";

export class JitsiWebinarManager {
  private static APP_ID = process.env.JITSI_APP_ID || "skillup_edu";
  private static APP_SECRET = process.env.JITSI_APP_SECRET || "jitsi_secret_key";

  public static generateWebinarToken(
    user: { id: string; name: string; email: string },
    roomName: string,
    isModerator: boolean
  ): string {
    const payload = {
      context: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          avatar: "",
        },
        features: {
          recording: isModerator ? "true" : "false",
          livestreaming: "true",
          screenSharing: isModerator ? "true" : "false",
        },
      },
      aud: "jitsi",
      iss: this.APP_ID,
      sub: process.env.JITSI_DOMAIN || "meet.jit.si",
      room: roomName,
      moderator: isModerator,
      exp: Math.floor(Date.now() / 1000) + 4 * 3600,
    };

    return jwt.sign(payload, this.APP_SECRET);
  }
}

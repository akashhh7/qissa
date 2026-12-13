export function getNickname() {
  return sessionStorage.getItem("qissa:nickname") ?? "";
}

export function saveNickname(nickname: string) {
  sessionStorage.setItem("qissa:nickname", nickname.trim());
}

export function saveParticipant(roomId: string, participantId: string) {
  sessionStorage.setItem(`qissa:participant:${roomId}`, participantId);
}

export function saveParticipantToken(roomId: string, participantToken: string) {
  sessionStorage.setItem(`qissa:participant-token:${roomId}`, participantToken);
}

export function getParticipant(roomId: string) {
  return sessionStorage.getItem(`qissa:participant:${roomId}`) ?? "";
}

export function getParticipantToken(roomId: string) {
  return sessionStorage.getItem(`qissa:participant-token:${roomId}`) ?? "";
}

import { useRef, useState } from "react";
import { PeerRoomSession } from "../services/PeerRoomSession.js";
import {
  clearRejoinSession,
  createDeviceId,
  normalizeRoomCode,
  readRejoinSession,
  saveRejoinSession,
} from "../lib/rejoin.js";
import { ENTER_ROOM_CODE_MESSAGE } from "../lib/constants.js";
import { getCameraPermissionMessage, requestBoothStream } from "./boothCamera.js";
import { useRoomLifecycleEffects } from "./useRoomLifecycleEffects.js";

export function usePeerRoom({ onPhoto, onCountdown }) {
  const [stage, setStage] = useState("join");
  const [joinStatus, setJoinStatus] = useState(
    "Share a room code or create a new photobooth.",
  );
  const [callStatus, setCallStatus] = useState("");
  const [participants, setParticipants] = useState([]);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [roomCode, setRoomCode] = useState("");
  const sessionRef = useRef(null);
  // The in-flight start ({ requestId, role, room }), or null. Gates duplicate
  // submits of the same attempt while allowing a deliberate different-room
  // join to supersede; only the owning request may clear it (a superseded
  // attempt settling late must not clear a newer attempt's flag).
  const pendingRef = useRef(null);
  const requestIdRef = useRef(0);
  const unmountedRef = useRef(false);

  const startSession = async (role, room, deviceId = null, rejoinToken = null, generatedRoom = false) => {
    const requestId = ++requestIdRef.current;
    pendingRef.current = { requestId, role, room, generatedRoom };
    let stream = null;
    let session = null;
    try {
      stream = await requestBoothStream();
      if (unmountedRef.current || requestId !== requestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (sessionRef.current) {
        sessionRef.current.destroy();
        sessionRef.current = null;
      }
      if (role === "guest") {
        saveRejoinSession(room, deviceId, rejoinToken);
      } else {
        // Hosting owns no guest recovery record: retire any saved one (e.g.
        // from a superseded guest auto-rejoin) so a reload cannot silently
        // rejoin the old guest room instead of returning to the join screen.
        clearRejoinSession();
      }
      session = new PeerRoomSession({
        stream,
        deviceId,
        rejoinToken,
        onRejoinToken: (token) => {
          if (role === "guest" && sessionRef.current === session) {
            saveRejoinSession(room, deviceId, token);
          }
        },
        onParticipants: setParticipants,
        onStatus: setCallStatus,
        onPhoto,
        onCountdown,
        onRoomFull: () => {
          if (sessionRef.current !== session) return;
          onCountdown(null);
          sessionRef.current = null;
          session.destroy();
          clearRejoinSession();
          setStage("join");
          setParticipants([]);
          setJoinStatus("This room is full. The limit is four participants.");
        },
        onRoomClosed: () => {
          if (sessionRef.current !== session) return;
          onCountdown(null);
          sessionRef.current?.destroy();
          sessionRef.current = null;
          clearRejoinSession();
          setRoomCode("");
          setStage("join");
          setParticipants([]);
          setJoinStatus("The room creator ended the photobooth.");
        },
        onConnectionFailed: (message) => {
          if (sessionRef.current !== session) return;
          sessionRef.current = null;
          session.destroy();
          onCountdown(null);
          setParticipants([]);
          setCameraEnabled(true);
          clearRejoinSession();
          setRoomCode("");
          setStage("join");
          setJoinStatus(message);
        },
      });
      sessionRef.current = session;
      setCameraEnabled(true);
      setStage("call");
      if (role === "host") session.startHost(room);
      else session.join(room);
    } catch (error) {
      console.error(`Could not ${role === "host" ? "create" : "join"} room:`, error);
      // Tear down whatever this attempt acquired — current or superseded —
      // so a throw after camera access never leaks tracks or leaves a
      // half-started session registered. destroy() also stops tracks;
      // stopping again is harmless.
      if (session) {
        if (sessionRef.current === session) sessionRef.current = null;
        try {
          session.destroy();
        } catch {
          // Best effort: tracks are stopped directly below.
        }
      }
      if (stream) stream.getTracks().forEach((track) => track.stop());
      // A superseded/unmounted attempt must not overwrite newer state.
      if (unmountedRef.current || requestId !== requestIdRef.current) return;
      setJoinStatus(
        stream
          ? "Something went wrong starting the booth — check the console and try again."
          : getCameraPermissionMessage(error),
      );
      setStage("join");
      // No camera means no booth: don't auto-join a room never entered later.
      if (role === "guest") clearRejoinSession();
    } finally {
      if (pendingRef.current?.requestId === requestId) pendingRef.current = null;
    }
  };

  const createRoom = (roomInput, setRoomInput) => {
    const typedRoom = normalizeRoomCode(roomInput);
    const room = typedRoom ||
      normalizeRoomCode(Math.random().toString(36).slice(2, 7));
    // Duplicate submits are ignored while a create is pending: the same
    // code, or another empty submit after an empty one. A different typed
    // code — or generating after a typed attempt — deliberately supersedes.
    if (
      pendingRef.current?.role === "host" &&
      (pendingRef.current.room === room ||
        (!typedRoom && pendingRef.current.generatedRoom))
    ) {
      return;
    }
    setRoomInput(room);
    setRoomCode(room);
    setCallStatus(`Opening photobooth "${room}"...`);
    startSession("host", room, null, null, !typedRoom);
  };

  const joinRoom = (roomInput, { rejoin = false } = {}) => {
    const room = normalizeRoomCode(roomInput || "");
    if (!room) {
      setJoinStatus(ENTER_ROOM_CODE_MESSAGE);
      return;
    }
    if (pendingRef.current?.role === "guest" && pendingRef.current.room === room) return;
    // Reuse this device's rejoin id, but persist only after camera access
    // succeeds. A token is room-scoped, so a different code starts with none.
    const saved = readRejoinSession();
    const deviceId = saved?.deviceId || createDeviceId();
    const rejoinToken = saved?.room === room ? saved.rejoinToken : null;
    setRoomCode(room);
    const verb = rejoin ? "Reconnecting to" : "Joining";
    setCallStatus(`${verb} photobooth "${room}"...`);
    startSession("guest", room, deviceId, rejoinToken);
  };

  const leaveRoom = () => {
    requestIdRef.current += 1;
    pendingRef.current = null;
    clearRejoinSession();
    setRoomCode("");
    sessionRef.current?.destroy();
    sessionRef.current = null;
    setParticipants([]);
    setCameraEnabled(true);
    setStage("join");
  };

  const toggleCamera = () => {
    const tracks = sessionRef.current?.stream.getVideoTracks() ?? [];
    if (tracks.length === 0) {
      setCallStatus("No camera track is available.");
      return;
    }

    const nextEnabled = !cameraEnabled;
    tracks.forEach((track) => {
      track.enabled = nextEnabled;
    });
    sessionRef.current?.setCameraEnabled(nextEnabled);
    setCameraEnabled(nextEnabled);
  };

  useRoomLifecycleEffects({
    sessionRef,
    requestIdRef,
    pendingRef,
    unmountedRef,
    joinRoom,
    setJoinStatus,
  });

  return {
    stage,
    setStage,
    joinStatus,
    setJoinStatus,
    callStatus,
    setCallStatus,
    participants,
    cameraEnabled,
    toggleCamera,
    roomCode,
    isHost: Boolean(sessionRef.current?.isHost),
    // A peer in its disconnect grace window is still part of the room, so it
    // keeps the session "connected" instead of flashing the waiting banner for
    // a brief blip. Peers that are still connecting (no stream, not yet
    // disconnected) continue not to count, as before. Capture readiness stays
    // strict in App (it needs every participant's live stream).
    connected: participants.some(
      (participant) =>
        !participant.local && (participant.stream || participant.connected === false),
    ),
    broadcastPhoto: (photo) => sessionRef.current?.broadcastPhoto(photo),
    broadcastCountdown: (value, meta) =>
      sessionRef.current?.broadcastCountdown(value, meta),
    createRoom,
    joinRoom,
    leaveRoom,
  };
}

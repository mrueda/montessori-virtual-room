import { expect, test } from "vitest";
import * as T from "three";
import { ageGroups } from "../domain/material";
import { materialsForRoom, rooms } from "../content/materials";
import {
  presentations,
  otherRooms,
  roomLessons,
  presentationFor,
  roomPresenter,
} from "../content/en/presentations";
import { staff, topics } from "../content/en/assistant";
import { tours } from "../content/en/tours";
import envelopes from "../content/en/speech.json";
import { speechCues, speechFace } from "../../walkthrough/people/speech";
import { roomWalk } from "../../walkthrough/school/roomWalk";
import { hosts } from "../../walkthrough/room";

test("each room has its own presentation and each recording has motion data", () => {
  for (const age of ageGroups)
    expect(presentations[roomLessons[age]].age).toBe(age);
  const names = [
    ...Object.values(presentations),
    ...Object.values(otherRooms),
  ].flatMap(({ steps }) => steps.map((step) => step.audio.split("/").pop()!));
  names.push(
    "welcome.mp3",
    ...Object.keys(staff).map((id) => id + ".mp3"),
    ...Object.keys(topics).map((id) => "ask-" + id + ".mp3"),
    ...tours[0].route.map((id) => "tour-" + id + ".mp3"),
  );
  expect(names.sort()).toEqual(Object.keys(envelopes).sort());
  for (const samples of Object.values(envelopes))
    expect(samples).toMatch(/^(?:[0-9a-f]{2})+$/);
});

test("every classroom material has a complete lesson from its own guide", () => {
  for (const age of ageGroups) {
    for (const { id } of materialsForRoom(rooms[age])) {
      const lesson = presentationFor(id, age);
      expect(lesson?.presenter, id).toBe(roomPresenter(age));
      expect(lesson?.age).toBe(age);
      expect(lesson?.steps).toHaveLength(4);
      expect(lesson?.steps.every((s) => s.caption.trim() && s.audio)).toBe(
        true,
      );
    }
  }
});

test("voice shapes follow the media position and release on silence or mute", () => {
  const audio = {
    currentSrc: "https://example.org/audio/welcome.mp3?v=1",
    volume: 1,
    currentTime: 0.32,
  } as HTMLAudioElement;
  const root = new T.Group();
  const mesh = new T.Mesh();
  const keys = Object.fromEntries(
    [
      "jawOpen",
      "mouthPucker",
      "mouthFunnel",
      "mouthStretch",
      "browInnerUp",
      "browOuterUpLeft",
      "browOuterUpRight",
      "mouthSmileLeft",
      "mouthSmileRight",
      "cheekSquintLeft",
      "cheekSquintRight",
    ].map((k, i) => [k, i]),
  );
  mesh.morphTargetDictionary = keys;
  const weights = (mesh.morphTargetInfluences = new Array<number>(
    Object.keys(keys).length,
  ).fill(0));
  root.add(mesh);
  const face = speechFace(root);
  face(speechCues(audio));
  expect(weights[keys.jawOpen]).toBeGreaterThan(0);
  expect(weights[keys.browInnerUp]).toBeGreaterThan(0.06);
  const first = [...weights];
  audio.currentTime = 1.42;
  face(speechCues(audio));
  expect(weights).not.toEqual(first);
  audio.currentTime = 0.32;
  face(speechCues(audio));
  expect(weights).toEqual(first);
  for (const change of [
    { paused: true },
    { volume: 0 },
    { muted: true },
    { ended: true },
    { currentSrc: "missing.mp3" },
    { currentTime: 1e6 },
  ]) {
    face(speechCues(audio));
    face(speechCues({ ...audio, ...change }));
    expect(weights.slice(0, 4)).toEqual([0, 0, 0, 0]);
  }
});

for (const age of ageGroups)
  test(age + " host moves along the aisle and waits near a visitor", () => {
    const host = hosts[age];
    const model = new T.Group();
    model.position.set(host.x, 0, host.z);
    model.rotation.y = host.yaw;
    const start = model.position.clone();
    const other = new T.Vector3(host.destination[0], 0, host.destination[1]);
    const eye = new T.Vector3(2, 1.3, 4);
    const step = roomWalk(model, host, 1.214);
    const run = (seconds: number) => {
      for (let i = 0; i < seconds * 30; i++) {
        const before = model.position.clone();
        step(1 / 30, eye);
        expect(model.position.distanceTo(before)).toBeLessThan(0.041);
      }
    };
    run(6.2);
    expect(model.position.distanceTo(start)).toBeGreaterThan(0.1);
    eye.copy(model.position).add(new T.Vector3(0, 1.4, 0.93));
    run(1);
    const stop = model.position.clone();
    run(3);
    expect(model.position.equals(stop)).toBe(true);
    eye.set(2, 1.3, 4);
    run(8);
    expect(model.position.distanceTo(other)).toBeLessThan(0.003);
    run(15);
    expect(model.position.distanceTo(start)).toBeLessThan(0.003);
  });

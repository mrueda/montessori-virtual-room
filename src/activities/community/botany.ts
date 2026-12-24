export type Trial = "light" | "gravity";
export type Direction = -1 | 0 | 1;
export type Observation = {
  id: Trial;
  direction: Direction;
  days: Direction[];
};
export function shoot({ id, direction, days }: Observation, control: boolean) {
  // Illustrative profiles in diagram units. A rotated container carries the
  // original shoot with it. Subsequent growth changes direction at the tip.
  const tilt = control || id === "light" ? 0 : direction;
  const points = [
    [0, 0],
    [tilt * 70, tilt ? 0 : -70],
  ];
  let angle = (tilt * Math.PI) / 2;
  for (const side of days) {
    const target = control || id === "gravity" ? 0 : side * 0.92;
    angle += (target - angle) * 0.62;
    const [x, y] = points.at(-1)!;
    points.push([x + Math.sin(angle) * 43, y - Math.cos(angle) * 43]);
  }
  return points;
}
export function observation(s: Observation, check: boolean) {
  const last = s.days.at(-1);
  const side = s.direction === 1 ? "right" : "left";
  const gravity = s.id === "gravity";
  if (!s.direction)
    return gravity
      ? "Turn the test pot sideways. Both plants get diffuse light."
      : "Move the test lamp. The control stays lit from above.";
  if (!s.days.length)
    return (
      (gravity ? "Pot turned " : "Lamp on the ") +
      side +
      ". Predict the direction of new growth."
    );
  if (s.days.length === 4)
    return gravity
      ? "The shoot curves upward against gravity. This is negative gravitropism."
      : "The shoot bends toward the light. This is positive phototropism.";
  return (
    "Day " +
    s.days.length +
    " of 4 · " +
    (check
      ? "Compare the newest segment with the upright control."
      : gravity
        ? "Look at the shoot tip above the sideways pot."
        : last !== s.direction
          ? "Watch how new growth responds to the moved lamp."
          : "Light from the " + side + ". Compare the tips.")
  );
}

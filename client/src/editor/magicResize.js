// Magic Resize (Smart Switch): proportionally rescales all objects to fit a new canvas size.

export function magicResizeObjects(objects, oldW, oldH, newW, newH) {
  if (!oldW || !oldH || !newW || !newH) return objects;
  const sx = newW / oldW;
  const sy = newH / oldH;
  const avg = Math.min(sx, sy);

  return objects.map((obj) => {
    const next = {
      ...obj,
      x: Math.round((obj.x || 0) * sx),
      y: Math.round((obj.y || 0) * sy),
    };

    if (obj.width !== undefined) next.width = Math.max(5, Math.round(obj.width * sx));
    if (obj.height !== undefined) next.height = Math.max(5, Math.round(obj.height * sy));
    if (obj.fontSize !== undefined) next.fontSize = Math.max(8, Math.round(obj.fontSize * avg));
    if (obj.letterSpacing !== undefined) next.letterSpacing = Number((obj.letterSpacing * avg).toFixed(1));
    if (obj.radius !== undefined) next.radius = Math.max(5, Math.round(obj.radius * avg));
    if (obj.outerRadius !== undefined) next.outerRadius = Math.max(10, Math.round(obj.outerRadius * avg));
    if (obj.innerRadius !== undefined) next.innerRadius = Math.max(5, Math.round(obj.innerRadius * avg));
    if (obj.strokeWidth !== undefined) next.strokeWidth = Math.max(0, Number((obj.strokeWidth * avg).toFixed(1)));
    if (obj.cornerRadius !== undefined) next.cornerRadius = Math.max(0, Math.round(obj.cornerRadius * avg));
    if (Array.isArray(obj.points)) {
      next.points = obj.points.map((v, i) => Number((v * (i % 2 === 0 ? sx : sy)).toFixed(1)));
    }
    return next;
  });
}

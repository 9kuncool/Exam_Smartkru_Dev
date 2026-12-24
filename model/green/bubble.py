"""Read answer sheets with round bubbles (แบบฝน). No model needed.

Shops sell many designs, so nothing about the size is fixed. The circles are found first, then one grid of rows and
columns is fitted to them. This works when groups are side by side and numbers run downwards.
"""
import cv2
import numpy as np

LONG_SIDE = 2200  # photos are resized to this, so the pixel sizes below always fit
MIN_CHOICES, MAX_CHOICES = 3, 5
MIN_ROWS = 4
MIN_SEEN = 0.45  # part of the bubbles that must be found as clear circles, the others are filled in from the grid
MARK_MIN = 0.15  # how much darker than an empty bubble a mark must be, from 0 to 1
UNSURE_MIN = 0.08
NUMBER_INK = 0.1  # how dark the printed question numbers are at least, from 0 to 1
MAX_SQUARE = 1.15  # area compared with an ellipse in the same tilted box: bubbles are near 1.0, square cells near 1.2


def find_circles(gray):
    """Return x, y, diameter, squareness for everything round that has the most common size."""
    # Make dark and bright photos look the same first
    small = cv2.resize(gray, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    paper = cv2.GaussianBlur(cv2.dilate(small, np.ones((15, 15), np.uint8)).astype(np.float32), (0, 0), 8)
    paper = cv2.resize(paper, gray.shape[::-1], interpolation=cv2.INTER_LINEAR)
    even = cv2.GaussianBlur(np.clip(gray / np.maximum(paper, 1) * 255, 0, 255).astype(np.uint8), (0, 0), 1.2)
    contours = []
    for block, difference in [(71, 6), (71, 14), (31, 8), (41, 25)]:  # thin pale circles and thick dark ones need different limits
        ink = cv2.adaptiveThreshold(even, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, block, difference)
        contours += cv2.findContours(ink, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)[0]
    circles = []
    for contour in contours:
        x, y, w, h = cv2.boundingRect(contour)
        if not (10 <= w <= 90 and 10 <= h <= 90 and 0.65 < w / h < 1.5):
            continue
        outline = cv2.convexHull(contour)
        hull = cv2.contourArea(outline)
        if 0.85 < hull / (np.pi / 4 * w * h) < 1.12 and cv2.contourArea(contour) > 0.8 * hull:
            box = cv2.minAreaRect(outline)[1]
            circles.append((x + w / 2, y + h / 2, (w + h) / 2, hull / (np.pi / 4 * box[0] * box[1])))
    if len(circles) < 20:
        return np.empty((0, 4))
    circles = np.array(sorted(circles, key=lambda c: -c[2]))
    # The outside and inside edge of one bubble are both found. Keep the outside one.
    keep = np.ones(len(circles), bool)
    for i, (x, y, d, _) in enumerate(circles):
        if keep[i]:
            near = np.hypot(circles[:, 0] - x, circles[:, 1] - y) < d / 2
            near[: i + 1] = False
            keep &= ~near
    circles = circles[keep]
    sizes = circles[:, 2]
    common = max(sizes, key=lambda d: (np.abs(sizes / d - 1) < 0.15).sum())
    circles = circles[np.abs(sizes / common - 1) < 0.3]
    # Bubbles look bigger where the paper is closer. Printed digits do not have the size expected at their place.
    terms = np.column_stack([np.ones(len(circles)), circles[:, :2]])
    use = np.ones(len(circles), bool)
    for _ in range(5):
        fit = np.linalg.lstsq(terms[use], circles[use, 2], rcond=None)[0]
        error = np.abs(circles[:, 2] / np.maximum(terms @ fit, 1) - 1)
        use = error < max(2 * np.median(error), 0.05)
    return circles[error < 0.17]


def grid_angle(points):
    """How far the sheet is turned, from the direction between neighbours. Works up to 45 degrees."""
    gap = points[:, None] - points[None]
    distance = np.hypot(gap[..., 0], gap[..., 1]) + np.eye(len(points)) * 1e9
    step = gap[np.arange(len(points)), distance.argmin(1)]
    angles = (np.degrees(np.arctan2(step[:, 1], step[:, 0])) + 45) % 90 - 45
    close = lambda a: np.abs((angles - a + 45) % 90 - 45) < 4
    best = max(np.arange(-45, 45), key=lambda a: close(a).sum())
    return best + np.mean((angles[close(best)] - best + 45) % 90 - 45)


def neighbour_slopes(points, size, along):
    """How much the grid lines lean at each place: a + b*x + c*y, fitted to pairs of neighbours along one axis."""
    ahead = points[None, :, along] - points[:, None, along]
    side = points[None, :, 1 - along] - points[:, None, 1 - along]
    ahead[(ahead < 0.8 * size) | (np.abs(side) > 0.35 * ahead)] = np.inf
    i, j = np.arange(len(points)), ahead.argmin(1)
    gaps = ahead[i, j]
    pitch = np.median(gaps[gaps < 4 * size]) if (gaps < 4 * size).any() else 0
    good = gaps < 1.4 * pitch
    if good.sum() < 20:
        return None, 0
    middle = (points[i] + points[j])[good] / 2
    slope = side[i, j][good] / gaps[good]
    terms = np.column_stack([np.ones(len(middle)), middle])
    use = np.ones(len(middle), bool)
    for _ in range(4):  # leave out the pairs that do not fit
        fit = np.linalg.lstsq(terms[use], slope[use], rcond=None)[0]
        error = np.abs(terms @ fit - slope)
        use = error < max(2.5 * np.median(error), 0.01)
    return fit, pitch


def slide(points, fit, along):
    """Follow the leaning grid lines to the middle of the sheet, so every bubble on one line gets the same value."""
    p, middle, steps = points.copy(), np.median(points[:, along]), 24
    step = (middle - points[:, along]) / steps
    for _ in range(steps):
        p[:, 1 - along] += step * (fit[0] + p @ fit[1:])
        p[:, along] += step
    return p[:, 1 - along]


def find_lines(values, pitch):
    """The values gather around the grid lines. Return the lines that have enough bubbles."""
    grid = np.arange(values.min() - pitch, values.max() + pitch, pitch / 20)
    height = np.exp(-(((grid[:, None] - values[None]) / (0.12 * pitch)) ** 2) / 2).sum(1)
    top = (height[1:-1] >= height[:-2]) & (height[1:-1] > height[2:]) & (height[1:-1] > 0.3 * np.percentile(height, 99.5))
    return grid[1:-1][top]


def split_groups(columns, pitch):
    """A wider space between columns starts a new group. All groups must have the same number of choices."""
    groups = np.split(np.arange(len(columns)), np.where(np.diff(columns) > 1.35 * pitch)[0] + 1)
    same = all(len(g) == len(groups[0]) for g in groups)
    return groups if same and MIN_CHOICES <= len(groups[0]) <= MAX_CHOICES else None


def find_grid(points, size):
    """Return bubble positions [group, row, choice, xy] and which bubbles were really seen, or None."""
    lean_x, pitch_x = neighbour_slopes(points, size, 0)
    lean_y, pitch_y = neighbour_slopes(points, size, 1)
    if lean_x is None or lean_y is None:
        return None
    u, v = slide(points, lean_y, 1), slide(points, lean_x, 0)
    columns, rows = find_lines(u, pitch_x), find_lines(v, pitch_y)
    if len(rows) < MIN_ROWS or len(columns) < MIN_CHOICES:
        return None

    groups = split_groups(columns, pitch_x)
    if groups is None:  # printed question numbers can look round too, but not in every row
        count = (np.abs(u[:, None] - columns) < 0.35 * pitch_x).sum(0)
        weakest = count.argsort()
        for n in range(1, len(columns) // 3 + 1):
            groups = split_groups(np.delete(columns, weakest[:n]), pitch_x)
            if groups is not None:
                columns = np.delete(columns, weakest[:n])
                break
        else:
            return None
    choices = len(groups[0])

    c, r = np.abs(u[:, None] - columns).argmin(1), np.abs(v[:, None] - rows).argmin(1)
    fits = (np.abs(u - columns[c]) < 0.35 * pitch_x) & (np.abs(v - rows[r]) < 0.35 * pitch_y)
    if fits.mean() < 0.5:
        return None
    seen = np.zeros((len(rows), len(columns)), bool)
    seen[r[fits], c[fits]] = True
    # Letters above the table or drawings below it can look like one more row
    real = (seen.sum(1) > 0.6 * np.median(seen.sum(1))) | (np.stack([seen[:, g].sum(1) for g in groups]).max(0) >= choices - 1)
    first, stop = real.argmax(), len(real) - real[::-1].argmax()
    fits &= (r >= first) & (r < stop)
    rows, seen, r = rows[first:stop], seen[first:stop], r - first
    if len(rows) < MIN_ROWS or np.diff(rows).max() > 3.5 * pitch_y or np.diff(rows).min() < 0.75 * pitch_y:  # more than one sheet
        return None
    # The last group is often shorter. Leave out its empty end.
    last = seen[:, groups[-1]].any(1)
    end = len(rows) - last[::-1].argmax()
    if seen[:, :-choices].mean() < MIN_SEEN or seen[:end, -choices:].mean() < MIN_SEEN:
        return None

    # Places of bubbles that were not seen come from a smooth curve through the others
    cc, rr = np.meshgrid(columns, rows)
    middle, spread = np.array([columns.mean(), rows.mean()]), np.array([np.ptp(columns), np.ptp(rows)])
    def terms(x, y):
        x, y = (x - middle[0]) / spread[0], (y - middle[1]) / spread[1]
        return np.stack([np.ones_like(x), x, y, x * y, x * x, y * y, x * x * y, x * y * y], -1)
    curve = np.linalg.lstsq(terms(columns[c[fits]], rows[r[fits]]), points[fits], rcond=None)[0]
    places = terms(cc, rr) @ curve
    places[r[fits], c[fits]] = points[fits]
    places = places.reshape(len(rows), len(groups), choices, 2).transpose(1, 0, 2, 3).reshape(-1, choices, 2)
    seen = seen.reshape(len(rows), len(groups), choices).transpose(1, 0, 2).reshape(-1, choices)
    total = len(rows) * (len(groups) - 1) + end
    return places[:total], seen[:total]


def darkness(gray, points, size):
    """How dark the middle of each bubble is, compared with the paper around it. 0 is paper, 1 is black."""
    # The paper changes slowly from place to place, so a small picture of it is enough and much faster
    small = cv2.resize(cv2.medianBlur(gray, 3), None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    paper = cv2.GaussianBlur(cv2.dilate(small, np.ones((int(size * 1.5 / 4) | 1,) * 2, np.uint8)).astype(np.float32), (0, 0), size / 4)
    paper = cv2.resize(paper, gray.shape[::-1], interpolation=cv2.INTER_LINEAR)
    ink = np.clip(1 - gray / np.maximum(paper, 1), 0, 1).astype(np.float32)
    radius = max(round(size * 0.33), 2)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * radius + 1,) * 2).astype(np.float32)
    mean = cv2.filter2D(ink, -1, disc / disc.sum())
    x = np.clip(points[:, 0].round().astype(int), 0, gray.shape[1] - 1)
    y = np.clip(points[:, 1].round().astype(int), 0, gray.shape[0] - 1)
    return mean[y, x]


def number_side(gray, places, turn, size):
    """Question numbers are printed left of the choices, so on the right means upside down. "left", "right", or None when it is not clear.

    Only the outer edges of the sheet count. Between two groups there are always numbers.
    """
    groups = np.split(places, np.flatnonzero(np.diff(places[:, 0, 1]) < 0) + 1)
    first, last = groups[0], groups[-1]
    away = np.arange(0.75, 2.3, 0.12)[None, :, None]  # how far the numbers can be from the choices, in columns
    ink, rows = [], []
    for group, edge, way in ((first, 0, -1), (last, -1, 1)):
        spots = group[:, edge, None] + way * away * (group[:, 1:2] - group[:, :1])
        dark = darkness(gray, spots.reshape(-1, 2) @ turn.T, size).reshape(len(group), -1).max(1)
        ink.append(np.median(dark))
        rows.append((dark > NUMBER_INK).mean())
    for side, other in ((0, 1), (1, 0)):
        if rows[side] >= 0.6 and ink[side] > 2 * ink[other]:
            return ("left", "right")[side]
    return None


def sharpen(gray):
    """Remove grain and make soft edges clear, for a photo from an old or badly focused camera."""
    soft = cv2.GaussianBlur(gray.astype(np.float32), (0, 0), 3)
    return np.clip(soft + 4 * (soft - cv2.GaussianBlur(soft, (0, 0), 8)), 0, 255).astype(np.uint8)


def locate(gray):
    """Return the bubble positions, which were seen, the turn of the sheet and the bubble size, or None."""
    circles = find_circles(gray)
    if not 20 <= len(circles) <= 4000:
        return None
    if np.median(circles[:, 3]) > MAX_SQUARE:  # a tilted green sheet: its square cells look round in an upright box
        return None
    size = float(np.median(circles[:, 2]))
    angle = np.radians(grid_angle(circles[:, :2]))
    turn = np.array([[np.cos(angle), -np.sin(angle)], [np.sin(angle), np.cos(angle)]])
    grid = find_grid(circles[:, :2] @ turn, size)
    return grid and (*grid, turn, size)


def read_bubbles(photo, sure=False, can_turn=True):
    """Return {(question, choice index): (kind, x, y)} with kind 0 empty, 1 marked, 2 unsure. None if no sheet is found.

    An upside down sheet is turned first. With sure, a sheet that does not show which side is up counts as not found.
    """
    scale = LONG_SIDE / max(photo.shape)
    gray = cv2.resize(photo, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    found = locate(gray) or locate(sharpen(gray))
    if found is None:
        return None

    places, seen, turn, size = found
    choices = places.shape[1]
    side = number_side(gray, places, turn, size) if can_turn else "left"
    if side == "right":
        upright = read_bubbles(photo[::-1, ::-1].copy(), can_turn=False)
        h, w = photo.shape
        return upright and {key: (kind, w - 1 - x, h - 1 - y) for key, (kind, x, y) in upright.items()}
    if sure and side is None:
        return None
    points = places.reshape(-1, 2) @ turn.T
    dark = darkness(gray, points, size).reshape(-1, choices)
    dark = dark - np.median(dark, axis=0)  # letters printed inside the bubbles are not marks
    strong = np.percentile(dark, 99)
    limit = max(MARK_MIN, 0.45 * strong)
    kinds = np.where(dark > limit, 1, np.where(dark > max(UNSURE_MIN, 0.2 * strong), 2, 0))
    # A pale mark is still the answer when it is the only mark in its question
    alone = ((kinds > 0).sum(1) == 1)[:, None] & (dark > MARK_MIN)
    kinds[alone] = 1
    kinds[seen.sum(1) < 2] = 2  # the row is hidden, so the teacher has to look
    points = points.reshape(-1, choices, 2) / scale
    return {
        (q + 1, c): (int(kinds[q, c]), *points[q, c]) for q in range(len(kinds)) for c in range(choices)
    }


def mark_pictures(photo, bubbles, count, side):
    """Return {"question-choice": small picture} for up to count marks, spread over the sheet and turned like the sheet."""
    last = max(choice for _, choice in bubbles)
    marked = [key for key, (kind, _, _) in bubbles.items() if kind == 1]
    if len(marked) > count:
        marked = [marked[i] for i in np.linspace(0, len(marked) - 1, count).round().astype(int)]
    first = np.array([bubbles[q, 0][1:] for q in range(1, max(q for q, _ in bubbles) + 1)])
    wide = np.median(np.hypot(*(np.array([bubbles[q, last][1:] for q in range(1, len(first) + 1)]) - first).T)) / last
    high = np.median(np.hypot(*np.diff(first, axis=0).T))
    # Only this bubble. A mark in the next row is no sign of the same hand, because it comes from the same answers
    step = ((np.arange(side) + 0.5) / side - 0.5) * 0.85 * min(1, high / wide)
    pictures = {}
    for q, c in marked:
        across = (np.array(bubbles[q, last][1:]) - bubbles[q, 0][1:]) / last  # from one choice to the next
        x = bubbles[q, c][1] + across[0] * step[None] - across[1] * step[:, None]
        y = bubbles[q, c][2] + across[1] * step[None] + across[0] * step[:, None]
        pictures[f"{q}-{c}"] = cv2.remap(photo, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR)
    return pictures


def alike(pictures, others):
    """How much the marks have the same shape, near 0 for marks filled in by hand twice. Only what differs from the average mark counts."""
    def own_shape(marks):
        marks = np.stack([np.asarray(m, np.float32).ravel() for m in marks])
        marks = (marks - marks.mean(1, keepdims=True)) / (marks.std(1, keepdims=True) + 1)
        return marks - marks.mean(0)

    a, b = own_shape(pictures), own_shape(others)
    return float((a * b).sum() / max(np.sqrt((a * a).sum() * (b * b).sum()), 1e-6))

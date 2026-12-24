"""Scan new fake photos from start to finish and count the mistakes.

python evaluate.py --photos 100
python evaluate.py --photos 100 --sheet two     (30 questions in two tables)
python evaluate.py --photos 100 --sheet bubble
python evaluate.py --photos 100 --messy         (crumpled paper, drawings, bad camera)
"""
import argparse
from concurrent.futures import ThreadPoolExecutor

import numpy as np

import fake_photo
from scan import Scanner
from sheet import SHOP, TWO_TABLES


def test_one(i):
    rng = np.random.default_rng(args.seed + i)
    sheet, corners, truth = fake_photo.fill_bubble_sheet(rng) if bubble else fake_photo.fill_sheet(rng, TWO_TABLES if args.sheet == "two" else SHOP, args.messy)
    photo, _ = fake_photo.take_photo(sheet, corners, rng, messy=args.messy)
    if i % 4 == 0 and not bubble:  # some teachers will scan upside down
        photo = photo[::-1, ::-1].copy()
    false_alarm = scanner.scan(fake_photo.make_background(rng).astype(np.uint8), 10) is not None
    result = scanner.scan(photo, truth["count"])
    wrong = 0
    if result:
        wrong = sum(got != (right[0] if len(right) == 1 else "") for got, right in zip(result["answers"], truth["answers"].values()))
    return truth, result, wrong, false_alarm


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=int, default=100)
    parser.add_argument("--seed", type=int, default=20_000_000, help="not used by make_data.py")
    parser.add_argument("--models", default="models")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--sheet", choices=["green", "two", "bubble"], default="green")
    parser.add_argument("--messy", action="store_true")
    args = parser.parse_args()
    bubble = args.sheet == "bubble"

    scanner = Scanner(args.models)
    with ThreadPoolExecutor(args.workers) as pool:
        tests = list(pool.map(test_one, range(args.photos)))
    for i, (truth, result, wrong, _) in enumerate(tests):
        if not result:
            print(f"photo {i}: sheet not found")
        elif wrong:
            print(f"photo {i}: {wrong} of {truth['count']} answers wrong, sheet of {truth['total']} read as {result['sheetQuestions']}")

    found = [t for t in tests if t[1]]
    questions = sum(t[0]["count"] for t in found)
    print(f"sheets found          {len(found)}/{args.photos}")
    print(f"sheet type right      {sum(t[1]['sheet'] == ('bubble' if bubble else 'green') for t in found)}/{len(found)}")
    print(f"sheet size right      {sum(t[0]['total'] == t[1]['sheetQuestions'] for t in found)}/{len(found)}")
    print(f"answers correct       {questions - sum(t[2] for t in found)}/{questions}")
    print(f"fully correct sheets  {sum(t[2] == 0 for t in found)}/{args.photos}")
    print(f"empty desks mistaken for a sheet  {sum(t[3] for t in tests)}/{args.photos}")

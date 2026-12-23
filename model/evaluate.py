"""Scan new fake photos from start to finish and count the mistakes.

python evaluate.py --photos 100
"""
import argparse
import time

import numpy as np

import fake_photo
from scan import Scanner

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=int, default=100)
    parser.add_argument("--seed", type=int, default=20_000_000, help="not used by make_data.py")
    args = parser.parse_args()

    scanner = Scanner()
    found = questions = wrong_answer = wrong_flag = codes = qr = perfect = false_alarm = 0
    seconds = []
    for i in range(args.photos):
        rng = np.random.default_rng(args.seed + i)
        sheet, _, truth = fake_photo.fill_sheet(rng)
        photo, _ = fake_photo.take_photo(sheet, rng)
        if i % 4 == 0:  # some teachers will scan upside down
            photo = photo[::-1, ::-1].copy()

        start = time.perf_counter()
        result = scanner.scan(photo, truth["count"], truth["choices"])
        seconds.append(time.perf_counter() - start)
        false_alarm += scanner.find_corners(fake_photo.make_background(rng).astype(np.uint8)) is not None
        if result is None:
            print(f"photo {i}: sheet not found")
            continue

        found += 1
        codes += result["studentCode"] == truth["code"]
        qr += result["examId"] == truth["exam_id"]
        mistakes = 0
        for number, right in truth["answers"].items():
            expected = right[0] if len(right) == 1 else ""
            mistakes += result["answers"][number - 1] != expected
            wrong_flag += (number in result["blank"]) != (not right) or (number in result["multiple"]) != (len(right) > 1)
        questions += truth["count"]
        wrong_answer += mistakes
        perfect += mistakes == 0 and result["studentCode"] == truth["code"]
        if mistakes or result["studentCode"] != truth["code"]:
            print(f"photo {i}: {mistakes} wrong answers, code {truth['code']} read as {result['studentCode']}")

    print(f"sheets found        {found}/{args.photos}")
    print(f"answers correct     {questions - wrong_answer}/{questions}")
    print(f"wrong blank/multiple flags  {wrong_flag}/{questions}")
    print(f"student codes       {codes}/{found}")
    print(f"QR codes            {qr}/{found}")
    print(f"fully correct sheets {perfect}/{args.photos}")
    print(f"empty desks mistaken for a sheet  {false_alarm}/{args.photos}")
    print(f"time per scan       {np.median(seconds) * 1000:.0f} ms on this computer")

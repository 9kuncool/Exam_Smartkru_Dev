# Answer sheet scanner

Finds an answer sheet in a photo and reads the marked bubbles. The models are saved as ONNX, so a phone can run them offline.

## How it works

1. **Corner model** finds the four black squares on the sheet. If one is missing, there is no scan. The app can use this for auto capture.
2. The sheet is straightened, using the exact centres of the squares. An upside-down sheet is turned.
3. The bubble positions are known from `layout.py`, so each bubble is cut out.
4. **Bubble model** reads each bubble as `empty`, `marked` or `erased`.
5. The result lists the answers, the student code, the exam ID from the QR code, and the questions that are blank, erased or have more than one mark.

It only reads the sheet made by `sheet.py`. Other sheets need their own layout.

## Setup

Needs Python 3.12 and a Thai font (see `FONTS` in `sheet.py`).

```bash
cd model
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## Commands

```bash
python sheet.py --questions 20 --choices "ก ข ค ง" --exam-id EXAM_ID   # blank sheet to print
python scan.py photo.jpg --questions 20 --choices "ก ข ค ง"            # read a photo
python make_data.py      # make fake training photos
python train.py bubbles
python train.py corners
python evaluate.py       # test the whole scan on new fake photos
```

## Training with real photos

The models have only seen fake photos so far. To improve them:

1. Print sheets, fill them in, and take photos with different phones and light.
2. Run `python cut_bubbles.py photos_folder`. It sorts the bubbles into `data/real/empty`, `marked` and `erased`.
3. Look through the folders and move the wrong ones.
4. Run `python train.py bubbles`. It reports the accuracy on real photos separately.

Do not commit real photos. They contain student names.

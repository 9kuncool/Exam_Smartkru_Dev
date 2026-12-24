# Answer sheet scanner

Reads three kinds of sheet, and finds out by itself which one is in the photo:

- **Green sheet**: the X-mark sheets sold in Thai shops, with 4 groups of 5 choices (ก ข ค ง จ) and 15, 20, 25 or 30 rows (60, 80, 100 or 120 questions).
- **Two-table sheet**: X marks in two separate tables, 15 rows each, with 4 choices (ก ข ค ง). 30 questions.
- **Bubble sheet**: round bubbles to fill in, with 3 to 5 choices and numbers running down each group.

## How the X-mark sheets are read

1. **Corner model** finds the 4 corners of the answer table. Two separate tables count as one, from the left edge of the first to the right edge of the second.
2. **Direction model** says if the table is upside down.
3. The corners are moved a little, until the printed lines and the dark number columns are where they should be. This also finds the kind of sheet, the number of rows and the height of the header. A last check moves all rows down by one if the last header row was taken as question 1. If the lines fit much better the other way up, they overrule the direction model.
4. The photo is refused when the lines do not fit well, because then the answers would be wrong. The teacher should take a new photo.
5. **Cell model** reads each cell as `empty`, `marked` (X or tick) or `cancelled` (erased, struck out or scribbled over). Light mirrored in the paper makes a mark pale, like an erased one, so cells in such glare are read from a copy with evened out contrast.

A cancelled X does not count. When one other X is left in the question, that one is the answer.

## How the bubble sheet is read

`bubble.py` uses no model. It finds the circles, fits one grid of rows and columns, and measures how dark each bubble is. It refuses the photo when the grid is not regular.

When it finds nothing, it tries once more on a sharpened copy without grain. This helps old phones with a weak camera. On 6 test photos per kind, sheets found: strong blur from 2 to 6, blur with grain from 4 to 6. A very dark photo is still not read.

Take one sheet per photo, held upright. A bubble hidden under another paper can be read as empty.

## The same sheet or the next student

The app must not save one sheet twice, but two students can give the same answers. `serve.py` compares the shape of the marks too, because nobody fills in a bubble the same way twice. When the shape is not clear, the app asks the teacher to press "ถ่ายเอง". This needs at least 8 marks on the sheet, and was tested with computer-made pencil marks, not yet with real students' sheets.

## Accuracy

Share of the answers read correctly on 330 new fake photos, with X marks in pen, pencil and very light pencil, and how many sheets were read at all:

| Photos | Green sheet | Two-table sheet |
|---|---|---|
| normal | 95.1% (109 of 110 sheets read) | 98.2% (50 of 50) |
| messy | 87.2% (90 of 110) | 92.6% (49 of 60) |

With fake glare on 28 other photos of green sheets, wrong answers on the sheets that are read:

| Glare | Without evening out | With |
|---|---|---|
| light | 11.9% | 4.5% |
| strong | 24.5% | 14.1% |

Strong glare can still give wrong answers. Move the phone or the lamp until the table has no white spot.

How single marks are read, on about 212 new fake photos with about 2,300 of each mark (9,202 for the pen):

| Mark | Should be | Read right |
|---|---|---|
| X in pen | an answer | 99.6% |
| X in 2B pencil | an answer | 99% |
| X in very light pencil | an answer | 83% |
| new X on top of correction fluid | an answer | 99.6% |
| correction fluid over an X in pencil | not an answer | 99% |
| correction fluid over an X in pen | not an answer | 93% |
| X with one line through it | not an answer | 33% |
| X on top of shading (631 marks) | not an answer | 86% |

A level line through an X is nearly always seen. A slanted line that follows one arm of the X is not: it looks like an X with one thick arm.

Small dark specks and smudges are sometimes read as an X.

`models/cells.*` is a mix: 25% of the weights are from the model before, and 75% from the same model after 10 more rounds with pencil, slashes, correction fluid and X on shading. The new weights alone read a few more normal X marks wrong.

## Limits

These sheets have no student code or QR code. The app must ask the teacher which exam and student the sheet belongs to.

Another number of groups or choices needs a new `Layout` in `sheet.py`, new training photos, and more training of the corner model (`train.py corners --start models/corners.pt`).

## Train on Google Colab

1. [Open train_colab.ipynb in Colab](https://colab.research.google.com/github/9kuncool/Exam_Smartkru_Dev/blob/nont-model/model/green/train_colab.ipynb) and choose a GPU.
2. Run the cells. They get the code from this branch, make the training photos, train and test.
3. Download `cells.onnx` and `corners.onnx`, and put them in `models/`.

### YOLO instead of the corner model

[train_yolo_colab.ipynb](https://colab.research.google.com/github/9kuncool/Exam_Smartkru_Dev/blob/nont-model/model/green/train_yolo_colab.ipynb) trains yolo11n-pose to find the table and its 4 corners, also on photos held sideways or upside down. Put the result, `table_yolo.onnx`, in `models/`. The scanner then uses it instead of `corners.onnx`. Remove the file to go back.

`make_yolo.py` makes the training photos. It is slow on Colab, so make them on your own computer and upload them as `green_yolo_colab.zip`.

YOLO (Ultralytics) has the AGPL-3.0 license. A closed product needs their paid license.

## Commands

```bash
python make_data.py               # make fake training photos in data/
python train.py cells             # or corners, or direction
python evaluate.py                # test the whole scan on new fake photos
python evaluate.py --sheet two    # the same for two-table sheets, or bubble
python evaluate.py --messy        # crumpled paper, drawings, shading, shaken or tilted camera
python scan.py photo.jpg --questions 60
python scan.py photo.jpg --questions 60 --choices "A B C D E"
```

`--choices` sets the labels in the result, from left to right on the sheet. The default is `ก ข ค ง จ`.

## Use it from the app

The app does not run the models itself. `npx expo start` in the project folder also starts `serve.py` on 127.0.0.1:8765 and stops it with Expo (see `metro.config.js`). It needs the Python environment in `model/.venv`.

A scanner that is already running is used as it is. After a change in the Python code, restart it. To run it alone and see every request, use `python serve.py` in `model/green`. With `SCANNER_URL` set, Expo starts no scanner and the app uses that address.

The scan screen takes photos again and again, and sends the next one while the last one is being checked. `serve.py` checks each photo: is a whole sheet in it, and is it a new sheet? The answers come back with the check, so when the sheet is steady its score shows at once and the photo is not sent again. Photos are 1280 pixels high when the phone offers that size: they read as well as 1600 and are smaller to send. The green box is the table that `serve.py` found in the last photo, so it follows a moving phone a little late.

A new sheet is known by the shape of its first 12 X marks, not only by their places, so two students with the same answers are still two sheets. Bubble marks all look alike, so there two sheets are different when at least 2 answers are different. Two bubble sheets with the same answers, one right after the other, are only seen as two when the first one is taken away before the next is shown.

An Android phone turns a photo by how the phone is tilted, but the screen stays upright. Held flat over a sheet, it can send a sideways photo. The app sends `turn` with each photo, from its EXIF value, and `serve.py` turns the photo back.

The phone sends the photo to the Expo dev server (`src/app/api/scan+api.ts`), which passes it to `serve.py`. A released app would need the scanner hosted on a server.

The training photos are all fake. Real photos of filled sheets are needed to know the real accuracy. Do not commit real photos, they contain student names.

To see what a phone really sends, start it with `python serve.py --quiet --keep out/phone_photos`. It saves the last 300 checked photos there, with the sheet that was found (`green`, `bubble` or `none`) in the name. The photos show students' answers, so delete them after the test.

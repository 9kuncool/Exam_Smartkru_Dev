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
5. **Cell model** reads each cell as `empty`, `marked` (X or tick) or `cancelled` (erased, struck out or scribbled over).

## How the bubble sheet is read

`bubble.py` uses no model. It finds the circles, fits one grid of rows and columns, and measures how dark each bubble is. It refuses the photo when the grid is not regular.

Take one sheet per photo, held upright. A bubble hidden under another paper can be read as empty.

## Accuracy

Share of all answers read correctly, on new fake photos. A sheet that is not found counts as all wrong. Photos with a corner of the table outside the picture are left out. Measured on 214 photos, about 55 of each kind, so expect a few percent more or less.

| Photos | Green sheet | Two-table sheet |
|---|---|---|
| normal | 96.6% (97.2% on the sheets that are not refused) | 97.6% (99.8%) |
| messy | 91.7% (92.8%) | 88.4% (97.8%) |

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

The app does not run the models itself. It needs two terminals on the same computer:

```bash
python serve.py                   # in model/green, listens on 127.0.0.1:8765
npx expo start                    # in the project folder
```

The scan screen takes photos again and again. `serve.py` first only checks each photo: is a whole sheet in it, and is it a new sheet? When the sheet is steady, the photo is kept and read in the background, so the next sheet can be shown at once.

The phone sends the photo to the Expo dev server (`src/app/api/scan+api.ts`), which passes it to `serve.py`. A released app would need the scanner hosted on a server.

The training photos are all fake. Real photos of filled sheets are needed to know the real accuracy. Do not commit real photos, they contain student names.

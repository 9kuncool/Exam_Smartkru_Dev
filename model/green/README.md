# Thai green answer sheet scanner

Reads the green answer sheets sold in Thai shops: 4 groups of 5 choices (ก ข ค ง จ), with 15, 20, 25 or 30 rows (60, 80, 100 or 120 questions).

## How it works

1. **Corner model** finds the 4 corners of the answer table.
2. The table is straightened, and turned if it is upside down.
3. The number of rows is found from the lines, so short and long sheets both work.
4. **Cell model** reads each cell as `empty`, `marked` (X or tick) or `cancelled` (erased, struck out or scribbled over).

These sheets have no student code or QR code. The app must ask the teacher which exam and student the sheet belongs to.

Sheets with another number of groups or choices need changes in `sheet.py`.

## Train on Google Colab

1. [Open train_colab.ipynb in Colab](https://colab.research.google.com/github/9kuncool/Exam_Smartkru_Dev/blob/nont-model/model/green/train_colab.ipynb) and choose a GPU.
2. Run the cells. They get the code from this branch, make the training photos, train and test.
3. Download `cells.onnx` and `corners.onnx`, and put them in `models/`.

## Commands

```bash
python make_data.py               # make fake training photos in data/
python train.py cells             # or corners
python evaluate.py                # test the whole scan on new fake photos
python scan.py photo.jpg --questions 60
```

The training photos are all fake. Real photos of filled sheets are needed to know the real accuracy. Do not commit real photos, they contain student names.

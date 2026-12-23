"""Where everything is on the answer sheet. All positions are in millimetres on A4."""

PAGE_W, PAGE_H = 210, 297

# Centres of the black corner squares: top-left, top-right, bottom-right, bottom-left
CORNERS = [(12, 12), (198, 12), (198, 285), (12, 285)]
CORNER_SIZE = 8
# Small extra square beside the top-left corner. It tells us if the sheet is upside down.
TOP_MARK = (24, 12)
TOP_MARK_SIZE = 4

QR_X, QR_Y, QR_SIZE = 156, 24, 30
BUBBLE_R = 2.6
CODE_DIGITS = 8
MAX_QUESTIONS = 60
ROWS_PER_COLUMN = 20


def code_bubbles():
    """Student code grid: list of (digit position, digit, x, y)."""
    return [
        (pos, digit, 32 + pos * 8, 58 + digit * 6.4)
        for pos in range(CODE_DIGITS)
        for digit in range(10)
    ]


def question_bubbles(count, choices):
    """Answer bubbles: list of (question number, choice, x, y)."""
    if not 1 <= count <= MAX_QUESTIONS:
        raise ValueError(f"question count must be 1-{MAX_QUESTIONS}")
    bubbles = []
    for i in range(count):
        column, row = divmod(i, ROWS_PER_COLUMN)
        for c, choice in enumerate(choices):
            bubbles.append((i + 1, choice, 32 + column * 58 + c * 8, 134 + row * 7.2))
    return bubbles

# Exam Smartkru

An app for teachers. It scans paper answer sheets with the phone camera and gives the scores.

## Built with

| Part | Technology | Folder |
| --- | --- | --- |
| Mobile app | React Native with [Expo](https://expo.dev) (not Flutter) | `src` |
| API | NestJS, Drizzle ORM and PostgreSQL | [`backend`](backend/README.md) |
| Sheet scanner | Python, OpenCV and ONNX models | [`model/green`](model/green/README.md) |

## What is missing

The scan screen works: it finds the sheet, takes the photo, reads the answers and shows the score. These parts are not made yet:

| Missing | How it is now |
| --- | --- |
| App connected to the API | The screens show sample data. The API in `backend` is ready but not used |
| Saving the scores | The results are lost when the teacher leaves the scan screen |
| Data kept on the phone | Everything the teacher adds is lost when the app closes |
| Scanning without internet | The photos go to `serve.py` on a computer. The scanner does not run on the phone yet |
| Login | Neither the app nor the API has one |
| Excel and PDF export | The buttons only show a message |
| Answer sheets made as PDF | The teacher uses sheets from a shop |
| QR code on the sheet | Sheets are matched to students by their order, so they must be scanned in number order |
| Correcting a saved score | Not possible |
| Admin website | Not started |
| Automatic tests | Only the score calculation in `backend` has a test. No Maestro tests for the app and no PyTest for the scanner |

## Get started

The scan screen also needs the scanner. `npx expo start` starts it too, once `model/.venv` is set up (see [`model`](model/README.md)).

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

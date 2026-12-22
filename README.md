# BabblyBloom: Speech Friend (Android)

Package `com.driris.babblybloom`. Version 1.7.0, code 9. Native Expo app.

## Get a new .aab
1. Raise `version` and `android.versionCode` in `app.json`, and the same two values in `tests/release-readiness.test.mjs`.
2. Push to the `android-app` branch, or re-run the last build in the **Actions** tab.
3. Download **BabblyBloom-aab** from the finished run and upload it to Play Console.

## Signing secrets (repository Settings > Secrets and variables > Actions)
| Name | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | The `.jks` file as base64 text |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_PASSWORD` | Only if the key has a different password |
| `ANDROID_KEY_ALIAS` | Only if it is not `babblybloom-upload` |

Never commit the keystore or its passwords.

## Exercises
All rhymes, pictures, sentences and tongue twisters are in `src/exercises.json`.

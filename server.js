const express = require('express');
const app = express();
app.use(express.json());

const admin = require('firebase-admin');

const serviceAccount = {
  type: "service_account",
  project_id: "voicelink-64e11",
  private_key_id: "07e73624b785358214f8db5c76001bb7638decc9",
  private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCoCtkaYfGAeZFG\nrWJiDYu7NtSrNaZZzp24io5ah9pzBcrcPBgKqzsrgwEipeAFNxMr/1L1Yiz/BqbA\nAMFJzuusAS2q619dWKrdrDAUEtgNJp8wHeB39gbsRpF1cjwCyi9Tg+/1nStkzIpc\nIyk7fZBPukYEKQOIBDsFAWfuaChJg19UQ+Vsa9QaLaDfut43xX5l0hiDMAOK9S4N\nweXezTFnJbwZk9fSHqKh3u26VQtvHTBgsoDLk/3LChVzyLkz4p17mtmiLPInL9yN\nXErcyR5DuT0IvVEwD0qz8gLRf+ay3TiIOdSAfuZtvcSEA9Y2c2vjteMRudngQDaI\n0gClIBE1AgMBAAECggEAC+GeeZLQwkJ2Lt7d/KxUA6PsFAHqVeG5vZ1QVN7Tp3vS\nnNFD6ucx+xDbcPF0/jFncd4u5aowH8T+38b946PVfncj3TigqMc2547/5D9z1rQz\nH7IRF7JFyYlwyfLOguz8PSWwPvfCpHEg3ERhKzNk03pKbote1ExmRuOTT2Q+avoZ\nVCEZpJVMIKsN/nll5xt1n6KJBwMIFfnfGBQlwm6n11+lv6FYSJGcarQo/TNtcTtm\nCR77+qhBuvKkG8m62ZTDpIJYnSejqT5bxnFYITfcuKXUt2Mem8vp3KMogwOr7ye+\nzk5LD/9pAEttGvj0KG1xrKRWbHMyBJAnP2nw23x0MQKBgQDZPhwxjY+5xsjNJ/0A\neVoztii0hvlN1fVVKJ3VgU60DluQ4Qidy9N87giwsAj704obsd3tbizWwrJS5HVq\nbYahLLvKIp3AcqzoQaxa/a2wRJhJDXpYtaG+wCYRoVcl3nT8H83HmMal/Cz44RaL\nlBDfHaWvArmUfCMhxEbYRMMKJQKBgQDGBar3xcfwncYNb231XI6U6zySrhPfC4g4\nXUaMANJ9u2DZCiiy3jQ4e5rrmarQr8MheLOBP/iRfujc2PNkP6lHACGj1gG0EQVy\nPeWFvSiN3BJckMTCbIEmi0E1iGDU5NVLnJxtIQoyWCf00JJD4w8+8KFcW+z6VnjU\nNUcz9GTV0QKBgQCrOfgw2noJHHQSt80DPaLqFU56E9SWE+jdqTjWGqg05Qgo5iXL\ncecMlfVFhkpeanp1n7jjNi6jSywQh79AFnnBuad+B9C86eX83h6CTWZEA5zgH35q\nQybsWTjoNnmhAHjGbC7efj08gMnVlFwXwamWoiCAE67AKSPrrm+EcJYl/QKBgQCi\nXXNZxamy+SqzSXJ3hHTEVj1MZ7+TWvlOfeyiTupIfaNjUpkcUGWxCmh0VYNhqTvt\n7fIBQFqnsc9thdXLlQdPWCQ9GfQ7mNlGWsofZoIiDxhfHbS3VhBvci79nd0HsrnR\nTZBVSon5zZ61dW74iuytRtCH0jf064IXPbgsOW+UgQKBgCDC3yVEK6oKxd2H/1s2\nPaBS1f/tSeLN1ADF2/ISXHvGuK5Bq181YW+BghjXB3NDDd3+1pqs2Ybfud34qyBN\n8Fcf0QZTwsURDw7kX4qizAtrWNnmXEzdbYcH0dx1iEdiCHyNTVVjGBs5+5yC/ENg\n+FICQmpyCR711dFMCs9Vobyq\n-----END PRIVATE KEY-----\n",
  client_email: "firebase-adminsdk-fbsvc@voicelink-64e11.iam.gserviceaccount.com",
  client_id: "113991059420623799303",
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://voicelink-64e11-default-rtdb.firebaseio.com"
});

const db = admin.database();

db.ref('users').on('child_changed', async (snapshot) => {
  const userId = snapshot.key;
  const data = snapshot.val();

  if (data?.incomingCall?.status === 'calling') {
    const fcmToken = data.fcmToken;
    if (!fcmToken) return;

    const message = {
      token: fcmToken,
      notification: {
        title: 'Входящий звонок',
        body: `${data.incomingCall.callerName} звонит вам`,
      },
      data: {
        type: 'incoming_call',
        callerId: data.incomingCall.callerId,
        callerName: data.incomingCall.callerName,
        roomId: data.incomingCall.roomId,
        audioOnly: String(data.incomingCall.audioOnly || false),
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'voicelink_calls',
          priority: 'max',
        }
      }
    };

    try {
      await admin.messaging().send(message);
      console.log('FCM sent to:', userId);
    } catch (e) {
      console.log('FCM error:', e.message);
    }
  }
});

app.get('/', (req, res) => res.send('VoiceLink FCM Server running'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server on port ${PORT}`));

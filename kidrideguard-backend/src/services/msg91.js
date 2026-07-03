const axios = require('axios');

/**
 * Sends an OTP SMS via MSG91.
 * You MUST create a DLT-approved SMS template in your MSG91 dashboard first
 * (mandatory for sending SMS to Indian numbers) and put its ID in MSG91_TEMPLATE_ID.
 * The template must contain a placeholder for the OTP, commonly written as ##OTP##.
 *
 * Docs: https://docs.msg91.com/reference/send-otp
 */
async function sendOtpSms(phone, otp) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;

  if (!authKey || !templateId) {
    // Fail loudly in production, but don't block local/dev testing.
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MSG91_AUTH_KEY or MSG91_TEMPLATE_ID missing in environment.');
    }
    console.warn(`[DEV MODE] MSG91 not configured. OTP for ${phone} is: ${otp}`);
    return { simulated: true };
  }

  const mobile = phone.startsWith('91') ? phone : `91${phone}`;

  const response = await axios.post(
    'https://control.msg91.com/api/v5/otp',
    {},
    {
      params: {
        template_id: templateId,
        mobile,
        authkey: authKey,
        otp,
      },
      headers: { 'Content-Type': 'application/json' },
    }
  );

  if (response.data?.type !== 'success') {
    throw new Error(`MSG91 failed to send OTP: ${JSON.stringify(response.data)}`);
  }

  return response.data;
}

module.exports = { sendOtpSms };

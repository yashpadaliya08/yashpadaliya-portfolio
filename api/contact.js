/**
 * Vercel Serverless Function: /api/contact
 * Keeps WEB3FORMS_ACCESS_KEY on the server so no key is exposed in client JS.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const accessKey = process.env.WEB3FORMS_ACCESS_KEY;
  if (!accessKey) {
    return res.status(500).json({
      success: false,
      message: 'Contact service is not configured on the server.'
    });
  }

  try {
    const { name, email, message } = req.body || {};
    const trimmedName = String(name || '').trim();
    const trimmedEmail = String(email || '').trim();
    const trimmedMessage = String(message || '').trim();

    if (!trimmedName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || !trimmedMessage) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid name, email, and message.'
      });
    }

    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        access_key: accessKey,
        subject: `Portfolio Contact from ${trimmedName}`,
        from_name: trimmedName,
        replyto: trimmedEmail,
        name: trimmedName,
        email: trimmedEmail,
        message: trimmedMessage
      })
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      return res.status(502).json({
        success: false,
        message: data.message || 'Failed to deliver message.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Message sent successfully.'
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Unexpected error while sending message.'
    });
  }
}

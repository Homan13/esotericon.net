# Mailing list on Buttondown, not an SES-built list

Sign-ups ("tell me when 2028 is announced") go to Buttondown's free tier through its plain HTML embed form. Buttondown handles double opt-in, unsubscribes, bounces, consent records and sending. The list will get only a few emails a year. Building this on SES would mean writing double opt-in, a sending tool, bounce and complaint handling and the compliance content ourselves: one to two days of work plus ongoing ownership, for little gain.

## Considered options

- **SES contact lists plus Lambda and DynamoDB:** keeps everything in AWS, but most of the work above has to be built by hand.
- **EmailOctopus free:** 2,500 subscribers, but adds its own branding. Switch to it if the list is likely to pass Buttondown's free limit of 100.
- **Kit:** free up to 10,000, but adds its own branding and has a creator-focused interface.
- **Mailchimp, MailerLite, Brevo:** smaller free tiers or heavier branding.

## Consequences

The sending domain needs Buttondown's DNS records in Route 53. Subscribers can be exported as CSV, so switching provider later is cheap.

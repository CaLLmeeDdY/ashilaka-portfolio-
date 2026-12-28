import "./field-notes.css";

const stories = [
  {
    id: "google",
    title: "Keep your sign-in on your own phone",
    alt: "NETASH_OS sign-in screen with Continue with Google",
    intro: "Go from a signal check to your saved sites without signing in again at the Hub.",
    body: "On your own phone, select Remember me before you tap Continue with Google. Choose the account you used for your site records. Close NETASH_OS and open it again to check that the dashboard returns.",
    tip: "On a shared handset, leave Remember me off and sign out when you finish. Closing the app alone can leave a saved session available to the next person."
  },
  {
    id: "hub",
    title: "Ask a technician for a second opinion",
    alt: "Technician Hub with My profile, Direct messages, Field Sites and Tech chat",
    intro: "Use a direct message when one colleague can help with a tricky installation.",
    body: "In Technician’s Hub, open My profile, add your working name and choose your specialty. List your profile and enable direct messages. Find your colleague in Technicians. Both of you need to allow messages.",
    tip: "Try a specific question like “The link drops only when the second router is connected. What would you check first?” Leave out passwords, customer names and site addresses. Tech chat is shared with other listed technicians."
  },
  {
    id: "fibre",
    title: "Check the cable before you crimp",
    alt: "Cheatcode 101 showing RJ45 Ethernet Terminations and ADSS fibre colour codes",
    intro: "A replacement plug is a good time to check how the other end is wired.",
    body: "Open Technician’s Hub, choose Cheatcode 101 and expand RJ45 Ethernet Terminations. For a straight-through cable, identify whether the existing end follows T568A or T568B. Use the same sequence at the new end.",
    tip: "Check the plug orientation against the guide before crimping. Run a wire-map test afterwards. A link light alone cannot confirm that every pair is wired correctly."
  }
];

export default function FieldNotes() {
  return <section id="field-notes" aria-labelledby="fn-title">
    <p className="eyebrow">NETASH_OS / Field notes</p>
    <h3 id="fn-title">Three guides for your next callout</h3>
    <div className="fn-grid">{stories.map(s =>
      <article key={s.id}>
        <a href={'/field-notes/'+s.id+'.webp'} target="_blank" rel="noreferrer" aria-label={'Enlarge screenshot for '+s.title+' in a new tab'}>
          <img loading="lazy" width="640" height="520" src={'/field-notes/'+s.id+'.webp'} alt={s.alt}/>
        </a>
        <h4>{s.title}</h4>
        <p>{s.intro}</p>
        <details>
          <summary>Read guide<span className="fn-hidden"> for {s.title}</span></summary>
          <p>{s.body}</p><p>{s.tip}</p>
        </details>
      </article>
    )}</div>
    <p className="fn-caption">Screenshots from an earlier Android build. Tap an image to enlarge it.</p>
    <a href="#android-release">Back to the Android download ↑</a>
  </section>;
}

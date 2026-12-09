/* ============ EDIT HERE ============ */
export const CONFIG = {
  whatsapp: "256743386839",   // WhatsApp number, country code first, no + or spaces
  location: "Kamapala, Uganda"                // e.g. "Fort Portal, Uganda". Leave empty to hide.
};
/* Supabase (the database behind the admin page). Leave both empty to keep the admin browser-only.
   Fill both in to turn on the real login and let every visitor see what you change.
   Both values are in Supabase: Project Settings > API. The anon key is meant to be public;
   what it can do is limited by the rules in supabase/schema.sql. */
export const SUPABASE = {
  url: "https://cbikrjzpudrecjrbbxqp.supabase.co",       // e.g. "https://abcdxyz.supabase.co"
  anonKey: "sb_publishable_D5TjKf7Cga5eSUZ1Zr2tMQ_P806KV4U"    // the "anon" / "publishable" key, NOT the service_role key
};
export const CATS = { stone:"Stone cladding", tile:"Tile fixing", plan:"House planning", elec:"Electrical & camera installation", plumb:"Plumbing" };
/* Add real photos: put images in the public/images folder and set img: "/images/name.jpg".
   size: "big" (large), "md" (medium), "sm" (small). */
export const PROJECTS = [
  { title:"Stone-clad feature wall",        cat:"stone", img:"", size:"big" },
  { title:"Bathroom floor and wall tiles",  cat:"tile",  img:"", size:"sm"  },
  { title:"Family home floor plan",         cat:"plan",  img:"", size:"sm"  },
  { title:"Entrance pillars in stone",      cat:"stone", img:"", size:"md"  },
  { title:"CCTV and security lighting",     cat:"elec",  img:"", size:"md"  },
  { title:"Kitchen and bathroom plumbing",  cat:"plumb", img:"", size:"md"  }
];
/* ================================== */

/* Before and after sliders. Put the two photos in public/images and set the paths,
   for example before: "/images/wall-before.jpg", after: "/images/wall-after.jpg".
   Take both photos from the same spot and angle so the slider lines up.
   Leave them empty to show a drawing until the photos are ready.
   cat is one of: stone, tile, plan, elec, plumb. */
export const BEFORE_AFTER = [
  { title:"Stone cladding makeover",   cat:"stone", before:"", after:"" },
  { title:"Bathroom tiling",           cat:"tile",  before:"", after:"" },
  { title:"From plan to finished home", cat:"plan", before:"", after:"" }
];

/* Client reviews. Only add real reviews that clients gave you, and ask them first.
   While this list is empty the Reviews section stays hidden on the website.
   cat is optional (stone, tile, plan, elec, plumb), stars is 1 to 5 (0 or leave out for no stars).
   Example:
   { name:"Client name", place:"Fort Portal", cat:"stone", stars:5, text:"What they said, in their words." } */
export const REVIEWS = [];
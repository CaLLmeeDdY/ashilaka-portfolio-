const el = id => document.getElementById(id)
const lessons = document.querySelectorAll('main details')
function filterLessons() {
  const query = el('search').value.trim().toLowerCase()
  const topic = el('topic').value
  let hits = 0
  for (const lesson of lessons) {
    lesson.hidden = (topic !== 'All' && lesson.dataset.cat !== topic) || !lesson.textContent.toLowerCase().includes(query)
    if (!lesson.hidden) hits++
  }
  el('count').textContent = hits + ' / ' + lessons.length + ' LESSONS'
}
el('search').oninput = filterLessons
el('topic').onchange = filterLessons
filterLessons()

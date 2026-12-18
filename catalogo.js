const flavors = [
  ['Chicha', '#722054', '#efd5ea', 0.84, 'La clásica chicha morada, bien heladita.'],
  ['Maracuyá', '#ad4c09', '#ffe797', 0.58, 'Ácida y dulce en cada mordida.'],
  ['Mango', '#c7460d', '#ffce8c', 0.81, 'Dulce como un mango madurito.'],
  ['Fresa', '#c6212c', '#ffccc2', 1, 'Dulce, jugosa y bien heladita.'],
  ['Chocolate', '#70371f', '#edc9ac', 0.54, 'Un antojo de chocolate bien frío.']
]
const $ = selector => document.querySelector(selector)
const stage = $('#stage'), photo = $('#photo'), nav = $('nav')
let current, zoom = 1, present = () => {}, draw = () => {}
const choices = flavors.map(([name, color, tint], index) => {
  const button = document.createElement('button')
  button.innerHTML = '<i aria-hidden="true"></i>' + name
  button.style.cssText = '--offset:' + index * 25 + '%;--color:' + color + ';--tint:' + tint
  button.onclick = () => selectFlavor(index)
  nav.append(button)
  return button
})
function selectFlavor(index) {
  current = (index + flavors.length) % flavors.length
  const [name, color, tint, size, line] = flavors[current]
  document.body.style.cssText = '--color:' + color + ';--tint:' + tint + ';--size:' + size
  $('h1').textContent = name
  $('p').textContent = line
  photo.src = current + '.webp'
  photo.alt = 'Marciano de ' + name
  choices.forEach((b, j) => b.setAttribute('aria-pressed', j === current))
  zoom = 1
  present()
  adjust(0)
}
function adjust(delta) {
  zoom = Math.min(2, Math.max(.7, zoom + delta))
  photo.style.setProperty('--zoom', zoom)
  $('#minus').disabled = zoom <= .7
  $('#plus').disabled = zoom >= 2
  draw()
}
$('.prev').onclick = () => selectFlavor(current - 1)
$('.next').onclick = () => selectFlavor(current + 1)
$('#minus').onclick = () => adjust(-.25)
$('#plus').onclick = () => adjust(.25)
selectFlavor(3)

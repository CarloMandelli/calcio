import './stile.css'
import { eSmartphone, leggiDispositivo } from './piattaforma/dispositivo'
import { mostraInvitoTelefono, mostraPaginaIniziale } from './rendering/interfaccia'

const radice = document.querySelector<HTMLElement>('#app')
if (!radice) throw new Error('Manca il contenitore #app')

if (eSmartphone(leggiDispositivo())) {
  mostraPaginaIniziale(radice)
} else {
  mostraInvitoTelefono(radice)
}

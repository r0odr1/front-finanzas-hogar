import { Component, input } from '@angular/core';

@Component({
  selector: 'app-centya-loader',
  standalone: true,
  templateUrl: './centya-loader.component.html',
  styleUrls: ['./centya-loader.component.scss'],
})
export class CentyaLoaderComponent {
  readonly title = input('Cargando tus finanzas');

  readonly description = input('Estamos actualizando tu información.', );
}
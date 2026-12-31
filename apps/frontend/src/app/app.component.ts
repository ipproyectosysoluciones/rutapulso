import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { ToasterComponent } from "./shared/components/toaster/toaster.component";

@Component({
  selector: "rtp-root",
  standalone: true,
  imports: [RouterOutlet, ToasterComponent],
  template: `
    <router-outlet />
    <rtp-toaster />
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
      }
    `,
  ],
})
export class AppComponent {
  title = "RUTAPULSO";
}

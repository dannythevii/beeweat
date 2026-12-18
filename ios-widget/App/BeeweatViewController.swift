// BEEWEAT — controller principale del guscio: registra il plugin del widget.
// Target: solo «App». In Main.storyboard la «Bridge View Controller» deve avere come classe BeeweatViewController.
// Se il guscio ha già un suo controller personalizzato, basta copiare la riga di capacitorDidLoad() lì dentro.
import UIKit
import Capacitor

class BeeweatViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(BeeweatWidgetPlugin())
    }
}

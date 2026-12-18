// BEEWEAT — spazio condiviso fra l'app e il widget dell'area riservata.
// Questo file va spuntato in ENTRAMBI i target: «App» e «BeeweatWidgetExtension».
import Foundation

enum BWShared {
    /// Lo stesso App Group va attivato su entrambi i target (Signing & Capabilities → App Groups).
    static let group = "group.com.beeweat.app"
    static var defaults: UserDefaults? { UserDefaults(suiteName: group) }

    static let kToken   = "bw_widget_token"    // chiave privata del widget (data dal server all'admin collegato)
    static let kURL     = "bw_widget_url"      // indirizzo Supabase
    static let kKey     = "bw_widget_key"      // chiave pubblica (publishable) di Supabase
    static let kDevice  = "bw_widget_device"   // codice casuale di questo telefono
    static let kInvalid = "bw_widget_invalid"  // il server ha rifiutato la chiave: l'app ne chiede una nuova
    static let kCache   = "bw_widget_cache"    // ultimi dati ricevuti (per quando manca la rete)

    static let widgetKind = "BeeweatAdminWidget"
}

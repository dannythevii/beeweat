// BEEWEAT — plugin «BeeweatWidget»: l'app web consegna al widget la chiave dell'area riservata.
// Target: solo «App». Si registra in BeeweatViewController.swift.
import Foundation
import Capacitor
import WidgetKit

@objc(BeeweatWidgetPlugin)
public class BeeweatWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BeeweatWidgetPlugin"
    public let jsName = "BeeweatWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setToken", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise)
    ]

    private func deviceId(_ d: UserDefaults) -> String {
        if let v = d.string(forKey: BWShared.kDevice), !v.isEmpty { return v }
        let v = UUID().uuidString
        d.set(v, forKey: BWShared.kDevice)
        return v
    }

    /// { hasToken, device }: hasToken è falso anche quando il server ha rifiutato la chiave.
    @objc func status(_ call: CAPPluginCall) {
        guard let d = BWShared.defaults else { call.reject("App Group \(BWShared.group) non attivo"); return }
        let token = d.string(forKey: BWShared.kToken) ?? ""
        call.resolve(["hasToken": !token.isEmpty && !d.bool(forKey: BWShared.kInvalid), "device": deviceId(d)])
    }

    @objc func setToken(_ call: CAPPluginCall) {
        guard let d = BWShared.defaults else { call.reject("App Group \(BWShared.group) non attivo"); return }
        guard let token = call.getString("token"), !token.isEmpty,
              let url = call.getString("url"), !url.isEmpty,
              let key = call.getString("key"), !key.isEmpty else { call.reject("dati mancanti"); return }
        d.set(token, forKey: BWShared.kToken)
        d.set(url, forKey: BWShared.kURL)
        d.set(key, forKey: BWShared.kKey)
        d.set(false, forKey: BWShared.kInvalid)
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    @objc func clear(_ call: CAPPluginCall) {
        if let d = BWShared.defaults {
            d.removeObject(forKey: BWShared.kToken)
            d.removeObject(forKey: BWShared.kCache)
            d.set(false, forKey: BWShared.kInvalid)
        }
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}

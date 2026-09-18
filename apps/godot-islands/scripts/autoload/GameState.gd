extends Node

signal nearby_changed(interactable: Node)
signal whisper(text: String)
signal hunt_changed
signal quest_changed

var islands: Dictionary = {}
var current_island_id: String = "rainy_village"
var nearby: Node = null
var quality: String = "high"
var wind: Vector2 = Vector2(0.35, 0.05)
var location: String = "village"
var storm_intensity: float = 0.65
var ui_blocking := false
var mystery_quiet := false


func _ready() -> void:
	_load_catalog()
	quality = str(SaveManager.data.get("quality", "high"))
	if OS.has_feature("web"):
		quality = "low"
	var mock := 0
	var wallet_cfg: Variant = islands.get("wallet", {})
	if typeof(wallet_cfg) == TYPE_DICTIONARY:
		mock = int(wallet_cfg.get("mockBalance", 0))
	var treasures: Array = SaveManager.data.get("treasures", [])
	if mock > 0 and Wallet.balance() < mock and treasures.is_empty():
		Wallet.set_balance(mock)


func _load_catalog() -> void:
	var file := FileAccess.open("res://data/islands.json", FileAccess.READ)
	if file == null:
		push_error("Missing island catalog")
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	islands = parsed
	current_island_id = str(parsed.get("starterIslandId", "rainy_village"))
	_detect_island()


func _detect_island() -> void:
	var id := current_island_id
	var js := Engine.get_singleton("JavaScriptBridge")
	if js and js.has_method("eval"):
		var q := str(js.eval("String(window.location.search || '')"))
		if q.find("burning") != -1:
			id = "burning_canyon"
	for arg in OS.get_cmdline_args():
		if arg.find("burning") != -1:
			id = "burning_canyon"
	for arg in OS.get_cmdline_user_args():
		if arg.find("burning") != -1:
			id = "burning_canyon"
	current_island_id = id


func island_name() -> String:
	if current_island_id == "burning_canyon":
		return "Burning Canyon"
	return "Rainy Village"


func intro_title() -> String:
	if current_island_id == "burning_canyon":
		return "DOUSE THE EMBERS"
	return ""


func intro_line() -> String:
	if current_island_id == "burning_canyon":
		return "Five vents still burn.\nStamp them out. Open the forge."
	return ""


func lock_hint() -> String:
	if current_island_id == "burning_canyon":
		return "Fire, then star, then house."
	return "Moon, then flower, then fish."


func chest_id() -> String:
	if current_island_id == "burning_canyon":
		return "canyon_chest"
	return "storm_chest"


func island_unlock_cost(id: String) -> int:
	var list: Variant = islands.get("islands", [])
	if typeof(list) != TYPE_ARRAY:
		return 0
	for item in list:
		if typeof(item) == TYPE_DICTIONARY and str(item.get("id", "")) == id:
			return int(item.get("unlockCost", 0))
	return 0


func set_nearby(node: Node) -> void:
	nearby = node
	nearby_changed.emit(node)


func say(text: String) -> void:
	whisper.emit(text)


func particle_amount(base: int) -> int:
	match quality:
		"low":
			return int(base * 0.35)
		"medium":
			return int(base * 0.65)
		_:
			return base


func has_item(id: String) -> bool:
	return id in SaveManager.data.get("inventory", [])


func add_item(id: String) -> void:
	var inv: Array = SaveManager.data.get("inventory", [])
	if id in inv:
		return
	inv.append(id)
	SaveManager.data["inventory"] = inv
	SaveManager.save()
	notify_quest()


func has_treasure(id: String) -> bool:
	return id in SaveManager.data.get("treasures", [])


func add_treasure(id: String) -> void:
	var list: Array = SaveManager.data.get("treasures", [])
	if id in list:
		return
	list.append(id)
	SaveManager.data["treasures"] = list
	SaveManager.save()
	notify_quest()


func map_found() -> bool:
	return ClueJournal.has("treasure_map") or SaveManager.has_discovered("treasure_map")


func hunt_started() -> bool:
	return map_found() and not has_treasure("village_chest")


func site_ready() -> bool:
	return map_found() and not has_treasure("village_chest")


func notify_quest() -> void:
	quest_changed.emit()
	hunt_changed.emit()


func lamps_lit() -> int:
	var n := 0
	for id in ["storm_lamp_0", "storm_lamp_1", "storm_lamp_2", "storm_lamp_3", "storm_lamp_4"]:
		if SaveManager.has_discovered(id):
			n += 1
	return n


func lamps_total() -> int:
	return 5


func light_lamp(id: String) -> bool:
	if SaveManager.has_discovered(id):
		return false
	SaveManager.discover(id)
	notify_quest()
	return true


func lamps_done() -> bool:
	return lamps_lit() >= lamps_total()


func vents_doused() -> int:
	var n := 0
	for id in ["canyon_vent_0", "canyon_vent_1", "canyon_vent_2", "canyon_vent_3", "canyon_vent_4"]:
		if SaveManager.has_discovered(id):
			n += 1
	return n


func vents_total() -> int:
	return 5


func douse_vent(id: String) -> bool:
	if SaveManager.has_discovered(id):
		return false
	SaveManager.discover(id)
	notify_quest()
	return true


func vents_done() -> bool:
	return vents_doused() >= vents_total()


func goal_text() -> String:
	if current_island_id == "burning_canyon":
		if has_treasure("canyon_chest"):
			return "The forge is quiet"
		if vents_done():
			return "OPEN the chest at the forge"
		return "Douse embers  %s / %s" % [vents_doused(), vents_total()]
	return ""

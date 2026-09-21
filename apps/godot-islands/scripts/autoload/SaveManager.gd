extends Node

const SAVE_PATH := "user://wonderrank_islands.json"

var data: Dictionary = {}


func _ready() -> void:
	load_save()


func default_save() -> Dictionary:
	return {
		"coins": 3030,
		"unlockedIslands": ["rainy_village"],
		"discoveries": [],
		"clues": [],
		"inventory": [],
		"keys": [],
		"treasures": [],
		"badges": [],
		"challengeStreak": 0,
		"quality": "high",
	}


func load_save() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		data = default_save()
		save()
		return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		data = default_save()
		return
	data = default_save()
	data.merge(parsed, true)


func save() -> void:
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file == null:
		push_warning("Could not write save to %s" % SAVE_PATH)
		return
	file.store_string(JSON.stringify(data, "\t"))
	file.close()


func has_discovered(id: String) -> bool:
	return id in data.get("discoveries", [])


func discover(id: String) -> void:
	var list: Array = data.get("discoveries", [])
	if id in list:
		return
	list.append(id)
	data["discoveries"] = list
	save()
	if GameState.has_method("notify_quest"):
		GameState.notify_quest()

extends Node

## Clues for the active island. Gameplay reads this; UI never invents the list.

signal found(id: String, title: String, body: String)
signal changed

const JOURNAL_ORDER := ["footprints", "lantern", "tree_symbol", "treasure_map", "treasure_site"]


func _ready() -> void:
	if not SaveManager.data.has("clues"):
		SaveManager.data["clues"] = []


func has(id: String) -> bool:
	return id in SaveManager.data.get("clues", [])


func collect(id: String) -> bool:
	if has(id):
		return false
	var list: Array = SaveManager.data.get("clues", [])
	list.append(id)
	SaveManager.data["clues"] = list
	SaveManager.discover(id)
	SaveManager.save()
	var meta := _meta(id)
	found.emit(id, str(meta.get("title", id)), str(meta.get("body", "")))
	changed.emit()
	GameState.notify_quest()
	return true


func rows() -> Array:
	var out: Array = []
	for id in JOURNAL_ORDER:
		var meta := _meta(id)
		out.append({
			"id": id,
			"title": str(meta.get("title", id)),
			"body": str(meta.get("body", "")),
			"have": has(id),
		})
	return out


func found_count() -> int:
	var n := 0
	for id in JOURNAL_ORDER:
		if has(id):
			n += 1
	return n


func _meta(id: String) -> Dictionary:
	var island: Dictionary = {}
	var list: Variant = GameState.islands.get("islands", [])
	if typeof(list) == TYPE_ARRAY:
		for item in list:
			if typeof(item) == TYPE_DICTIONARY and str(item.get("id", "")) == GameState.current_island_id:
				island = item
				break
	var clues: Variant = island.get("clues", [])
	if typeof(clues) == TYPE_ARRAY:
		for c in clues:
			if typeof(c) == TYPE_DICTIONARY and str(c.get("id", "")) == id:
				return c
	return {}


func lock_sequence() -> PackedStringArray:
	var island: Dictionary = {}
	var list: Variant = GameState.islands.get("islands", [])
	if typeof(list) == TYPE_ARRAY:
		for item in list:
			if typeof(item) == TYPE_DICTIONARY and str(item.get("id", "")) == GameState.current_island_id:
				island = item
				break
	var seq: Variant = island.get("lockSequence", ["moon", "leaf", "fish"])
	var out := PackedStringArray()
	if typeof(seq) == TYPE_ARRAY:
		for s in seq:
			out.append(str(s))
	return out

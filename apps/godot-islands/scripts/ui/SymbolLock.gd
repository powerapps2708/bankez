class_name SymbolLock
extends CanvasLayer

signal solved
signal cancelled

const ICONS := {
	"moon": "☾  Moon",
	"leaf": "❀  Flower",
	"fish": "🐟  Fish",
	"star": "★  Star",
	"fire": "▲  Fire",
	"home": "⌂  House",
}

var _picked: PackedStringArray = []
var _slots: Array[Label] = []
var _hint: Label


func _ready() -> void:
	layer = 90
	visible = false
	process_mode = Node.PROCESS_MODE_ALWAYS


func open_lock() -> void:
	for c in get_children():
		c.free()
	_picked = PackedStringArray()
	_slots.clear()
	var vs := get_viewport().get_visible_rect().size
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(root)
	var dim := ColorRect.new()
	dim.color = Color(0.02, 0.04, 0.05, 0.72)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	root.add_child(dim)
	var panel := ColorRect.new()
	panel.color = Color(0.14, 0.12, 0.1, 0.98)
	panel.mouse_filter = Control.MOUSE_FILTER_STOP
	panel.size = Vector2(minf(vs.x - 48.0, 560.0), minf(vs.y - 80.0, 460.0))
	panel.position = (vs - panel.size) * 0.5
	root.add_child(panel)
	var title := Label.new()
	title.text = "Tap in order"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 22)
	title.add_theme_color_override("font_color", Color.WHITE)
	title.position = panel.position + Vector2(16, 14)
	title.size = Vector2(panel.size.x - 32, 28)
	title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(title)
	for i in 3:
		var slot := Label.new()
		slot.text = "·"
		slot.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		slot.add_theme_font_size_override("font_size", 40)
		slot.add_theme_color_override("font_color", Color(1.0, 0.86, 0.5))
		slot.position = panel.position + Vector2(panel.size.x * 0.5 - 150 + i * 100, 48)
		slot.size = Vector2(90, 48)
		slot.mouse_filter = Control.MOUSE_FILTER_IGNORE
		root.add_child(slot)
		_slots.append(slot)
	var keys := ["moon", "leaf", "star", "fish", "fire", "home"]
	var gap := 12.0
	var btn_w := (panel.size.x - 40.0 - gap) / 2.0
	var btn_h := 56.0
	for i in keys.size():
		var b := Button.new()
		var key: String = keys[i]
		b.text = str(ICONS.get(key, "?"))
		b.add_theme_font_size_override("font_size", 20)
		b.size = Vector2(btn_w, btn_h)
		var col := i % 2
		var row := int(i / 2.0)
		b.position = panel.position + Vector2(20 + col * (btn_w + gap), 110 + row * (btn_h + 8))
		b.pressed.connect(_press.bind(key))
		root.add_child(b)
	_hint = Label.new()
	_hint.text = GameState.lock_hint()
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_theme_font_size_override("font_size", 16)
	_hint.add_theme_color_override("font_color", Color(0.9, 0.92, 0.94))
	_hint.position = panel.position + Vector2(16, panel.size.y - 86)
	_hint.size = Vector2(panel.size.x - 32, 28)
	_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(_hint)
	var close := Button.new()
	close.text = "Back"
	close.position = panel.position + Vector2(panel.size.x * 0.5 - 70, panel.size.y - 48)
	close.size = Vector2(140, 36)
	close.pressed.connect(_cancel)
	root.add_child(close)
	visible = true


func _cancel() -> void:
	visible = false
	cancelled.emit()


func _need() -> PackedStringArray:
	var need := ClueJournal.lock_sequence()
	if need.is_empty():
		return PackedStringArray(["moon", "leaf", "fish"])
	return need


func _press(key: String) -> void:
	if _picked.size() >= 3:
		return
	_picked.append(key)
	var mark := "·"
	match key:
		"moon":
			mark = "☾"
		"leaf":
			mark = "❀"
		"fish":
			mark = "🐟"
		"star":
			mark = "★"
		"fire":
			mark = "▲"
		"home":
			mark = "⌂"
	_slots[_picked.size() - 1].text = mark
	if _picked.size() < 3:
		return
	var need := _need()
	var ok := _picked.size() == need.size()
	if ok:
		for i in need.size():
			if _picked[i] != need[i]:
				ok = false
				break
	if ok:
		visible = false
		solved.emit()
	else:
		_hint.text = GameState.lock_hint()
		_picked = PackedStringArray()
		for s in _slots:
			s.text = "·"
		Sfx.mystery()

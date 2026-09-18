class_name CameraLook
extends Control

signal look(yaw: float, pitch: float)

var _id := -1
var _last := Vector2.ZERO


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP


func _gui_input(event: InputEvent) -> void:
	if GameState.ui_blocking:
		return
	if event is InputEventScreenTouch:
		var t := event as InputEventScreenTouch
		if t.pressed:
			_id = t.index
			_last = t.position
		elif t.index == _id:
			_id = -1
		accept_event()
	elif event is InputEventScreenDrag:
		var d := event as InputEventScreenDrag
		if d.index != _id:
			return
		_emit(d.position)
		accept_event()
	elif event is InputEventMouseButton and (event as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		var mb := event as InputEventMouseButton
		if mb.pressed:
			_id = 0
			_last = mb.position
		else:
			_id = -1
		accept_event()
	elif event is InputEventMouseMotion and _id != -1:
		_emit((event as InputEventMouseMotion).position)
		accept_event()


func _emit(pos: Vector2) -> void:
	var delta := pos - _last
	_last = pos
	look.emit(-delta.x * 0.006, -delta.y * 0.004)

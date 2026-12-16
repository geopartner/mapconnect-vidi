/*
 * @author     Gunnar Jul Jensen <gjj@geopartner.dk>
 * @copyright  2026 Geopartner Landinspektører A/S
 * @license    http://www.gnu.org/licenses/#AGPL  GNU AFFERO GENERAL PUBLIC LICENSE 3
 */

import React from "react";
import styleObject from "./style.js";

/**
 * Generic modal for editing an existing item or adding a new one.
 * props:
 *   title, items [{ id, ...fields }], selectedId,
 *   fields [{ key, label, required }] (default: DEFAULT_FIELDS), onSave(item) -> Promise, onClose()
 */
const DEFAULT_FIELDS = [
    { key: 'firmanavn', label: 'Firmanavn', required: true },
    { key: 'firmanavn2', label: 'Firmanavn 2' },
    { key: 'adresse', label: 'Adresse' },
    { key: 'postnr', label: 'Postnr' }
];

class EditItemModal extends React.Component {
    static defaultProps = {
        fields: DEFAULT_FIELDS
    };

    constructor(props) {
        super(props);
        this.state = {
            ...this.createItemState(this.findItem(props.selectedId)),
            isSaving: false,
            error: ''
        };
    }

    findItem = (id) => {
        if (!id) {
            return null;
        }
        return (this.props.items || []).find((item) => String(item.id) === String(id)) || null;
    };

    createItemState = (item) => {
        const values = {};
        this.props.fields.forEach((field) => {
            values[field.key] = item?.[field.key] || '';
        });
        return { id: item ? item.id : 0, values };
    };

    handleSelectChange = (e) => {
        this.setState({ ...this.createItemState(this.findItem(e.target.value)), error: '' });
    };

    handleFieldChange = (key, value) => {
        this.setState((prev) => ({ values: { ...prev.values, [key]: value } }));
    };

    isValid = () => {
        return this.props.fields.every((field) => !field.required || String(this.state.values[field.key] || '').trim());
    };

    handleSave = async () => {
        if (!this.isValid()) {
            return;
        }
        const item = { id: this.state.id };
        this.props.fields.forEach((field) => {
            item[field.key] = String(this.state.values[field.key] || '').trim();
        });
        this.setState({ isSaving: true, error: '' });
        try {
            await this.props.onSave(item);
        } catch (e) {
            console.error("Error saving item:", e);
            this.setState({ isSaving: false, error: 'Kunne ikke gemmes' });
        }
    };

    render() {
        const { title, items, fields, onClose } = this.props;
        const { id, values, isSaving, error } = this.state;
        const isNew = !id;
        const labelKey = fields[0].key;

        return (
            <div style={styleObject.modalOverlay} onMouseDown={(e) => e.stopPropagation()}>
                <div style={styleObject.modalContent}>
                    <p className="fw-bold">{isNew ? `Tilføj ${title.toLowerCase()}` : `Rediger ${title.toLowerCase()}`}</p>

                    <div className="mb-2">
                        <label className="form-label">{title}</label>
                        <select
                            className="form-control"
                            value={id || ''}
                            onChange={this.handleSelectChange}
                            disabled={isSaving}
                        >
                            <option value="">+ Ny</option>
                            {(items || []).map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item[labelKey]}
                                </option>
                            ))}
                        </select>
                    </div>

                    {fields.map((field, index) => (
                        <div className="mb-2" key={field.key}>
                            <label className="form-label">{field.label}</label>
                            <input
                                className="form-control"
                                type="text"
                                placeholder={field.label}
                                value={values[field.key]}
                                disabled={isSaving}
                                autoFocus={index === 0}
                                onChange={(e) => this.handleFieldChange(field.key, e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') this.handleSave(); }}
                            />
                        </div>
                    ))}

                    {error && <div className="text-danger mb-2">{error}</div>}

                    <div className="d-flex gap-2 mt-3">
                        <div className="flex-grow-1"></div>
                        <button type="button" className="btn btn-outline-danger" onClick={onClose} disabled={isSaving}>
                            Annuller
                        </button>
                        <button type="button" className="btn btn-primary" onClick={this.handleSave} disabled={isSaving || !this.isValid()}>
                            {isNew ? 'Opret' : 'Gem'}
                        </button>
                    </div>
                </div>
            </div>
        );
    }
}

export default EditItemModal;

/*
 * @author     Gunnar Jul Jensen <gjj@geopartner.dk>
 * @copyright  2026 Geopartner Landinspektører A/S
 * @license    http://www.gnu.org/licenses/#AGPL  GNU AFFERO GENERAL PUBLIC LICENSE 3
 */

import React from "react";
import EditDialog from './EditDialog.js';
import PipeMethodComponent from "./PipeMethodComponent.js";
import PipeTerrainComponent from "./PipeTerrainComponent.js";
import styleObject from "./style.js";
import UrlDialog from "./UrlDialog.js";
import ExcelExport from "./ExcelExport.js";

const MAPSTATUS_MODULE_NAME = `mapstatus`;
class FeatureTablePipe extends React.Component {
    constructor(props) {
        super(props);

        this.state = {
            isNumeric: true,
            mouseClickXY: props.mouseClickXY || { x: 0, y: 0 },
            showModal: false,
            selectedFeature: {},
            selectedFeatureId: 0,
            selectedRowIndex: -1,
            sortKey: 'id',
            sortDirection: 'asc',
            urlDialog: ''
        };
        this.columns = [
            { key: '-', label: '', isNumeric: false,  visible: !this.props.isReadOnly },
            { key: '#', label: '', isNumeric: false,  visible: !this.props.isReadOnly }, 
            { key: 'fra_brønd', label: 'Opstr.', isNumeric: false, visible: true },
            { key: 'fra_broend_dybde', label: 'Dybde opstr.', isNumeric: true, visible: true },
            { key: 'til_brønd', label: 'Nedstr.', isNumeric: false, visible: true },
            { key: 'til_broend_dybde', label: 'Dybde nedstr.', isNumeric: true, visible: true },
            { key: 'system', label: 'System', isNumeric: false, visible: true },
            { key: 'kategori', label: 'Kategori', isNumeric: false, visible: true },
            { key: 'materiale', label: 'Materiale', isNumeric: false,  visible: true },
            { key: 'handelsmål', label: 'Rør diameter', isNumeric: true, visible: true },
            { key: 'længde', label: 'Længde', isNumeric: true, visible: true },
            { key: 'fra_kote', label: 'Fra kote', isNumeric: true, visible: true },
            { key: 'til_kote', label: 'Til kote', isNumeric: true, visible: true },
            { key: 'fysiskindeks', label: 'Fysisk indeks', isNumeric: true, visible: true },
            { key: 'metode', label: 'Metode', isNumeric: false, visible: true },
            { key: 'terraen', label: 'Terræn', isNumeric: false, visible: true },
            { key: 'antalstik_ledning', label: 'Antal stik', isNumeric: true, visible: true },
            { key: 'bem', label: 'Bemærkning', isNumeric: false, visible: true },
            { key: 'video', label: <i className="bi bi-camera-video"></i>, isNumeric: false, visible: true },
            { key: 'pdf', label: <i className="bi bi-file-pdf"></i>, isNumeric: false, visible: true },
        ];
        this.tableContainerRef = React.createRef();
    };
    rowRefs = [];

    scrollToRow = () => {
   
        const row = this.rowRefs[this.state.selectedRowIndex];
        const container = this.tableContainerRef.current;
        if (!row || !container) return; 

        const rowRect = row.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();

        const offset = rowRect.top - containerRect.top;

        container.scrollTo({
            top: container.scrollTop + offset - container.clientHeight / 2 + row.clientHeight / 2,
            behavior: "smooth"
       });

    };

    handleUpdateSelected(selectedFeatureId) {
        if (!selectedFeatureId) return;
        if (selectedFeatureId === this.state.selectedFeatureId) {
            console.log("Same feature selected again, skipping update", selectedFeatureId);
            return;
        }

        const si = this.props.featuresManager
        ?.getFeatures()
        .findIndex(f => f.properties.id == selectedFeatureId);
        if (si === this.state.selectedRowIndex) return;

        this.setState({
            selectedRowIndex: si,
            selectedFeatureId: selectedFeatureId
        });

        this.scrollToRow();
        this.props.featuresManager?.hilite(selectedFeatureId);

        const feature = selectedFeatureId === 0
        ? null
        : this.props.featuresManager?.byId(selectedFeatureId);

        this.props.onTableRowClick(feature, selectedFeatureId);
    };

    componentDidMount() {
        this.setState({ selectedRowIndex: -1 });
         if (!this.props.backboneEvents) return;
         this._onUpdateSelected = this.handleUpdateSelected.bind(this);

        this.props.backboneEvents
        .get()
        .on(`${MAPSTATUS_MODULE_NAME}:updateSelected`, this._onUpdateSelected);
    };

    componentWillUnmount() {
        if (!this.props.backboneEvents || !this._onUpdateSelected) return;
        this.props.backboneEvents
        .get()
        .off(`${MAPSTATUS_MODULE_NAME}:updateSelected`, this._onUpdateSelected);
    };

    updateData = () => {
        const skema = this.props.skema
        this.props.featuresManager?.saveFeatureAsync(skema, this.props.activeProject);
        this.forceUpdate();
    };

    onBemClick = (e, feature) => {
        if (this.props.isReadOnly) {
            return;
        }
        if (this.state.showModal) {
            return;
        }
        e.stopPropagation();
        this.setState({
            selectedFeature: feature,
            showModal: true,
            mouseClickXY: { x: e.clientX, y: e.clientY }
        });
    }


    handleVideoLink = (id) => {
        const skema = this.props.skema;
        this.setState({ showModal: false });
        this.props.featuresManager?.getLedningFilmfilAsync(skema, id)
            .then((url) => {
                if (url) {
                    this.setState({ urlDialog: url });
                    // window.open(url, '_blank');
                } else {
                    alert("Ingen video fundet for denne ledning.");
                }
            })
            .catch((error) => {
                console.error("Error fetching video link:", error);
                alert("Fejl ved hentning af video link: " + error.message);
            });
    };

    handlePdfLink = (id) => {
        const skema = this.props.skema;
        this.setState({ showModal: false });
        this.props.featuresManager?.getLedningRapportnrAsync(skema, id)
            .then((url) => {
                if (url) {
                    this.setState({ urlDialog: url });
                } else {
                    alert("Ingen PDF fundet for denne ledning.");
                }
            })
            .catch((error) => {
                console.error("Error fetching PDF link:", error);
                alert("Fejl ved hentning af PDF link: " + error.message);
            });
    };

    handleHeaderClick = (event) => {
        if (event.target.tagName !== 'TH') return;
        const clickedIndex = event.target.cellIndex;
        const column = this.columns[clickedIndex];
        const sortKey = this.columns[clickedIndex].key;
        const isSameColumn = this.state.sortKey === sortKey;
        const newDirection = isSameColumn && this.state.sortDirection === 'asc' ? 'desc' : 'asc';
        this.setState({
            isNumeric: column.isNumeric,
            sortKey,
            sortDirection: newDirection
            
        });
        this.forceUpdate();
    }

    onRowClick = (feature, index) => {
        this.setState({
            selectedRowIndex: index,
            selectedFeatureId: feature.properties.id
        });
        if (this.props.autoZoom) {
            this.props.featuresManager?.zoomToFeature(feature);
        }
        this.props.featuresManager?.hilite(feature.properties.id);
        this.setState({ selectedFeature: feature });
    }

    handleRowMultiSelect = (feature, event) => {
        const { selectedFeatureIds } = this.props;
        const featureId = feature.properties.id;
        if (event.shiftKey && selectedFeatureIds.count > 0) {
            const features = this.props.featuresManager?.getFeatures() || [];
            const lastSelectedIndex = features.findIndex(f => f.properties.id === selectedFeatureIds.getAll()[selectedFeatureIds.count - 1]);
            const currentIndex = features.findIndex(f => f.properties.id === featureId);
            const range = [lastSelectedIndex, currentIndex].sort((a, b) => a - b);
            const newSelectedFeatures = features.slice(range[0], range[1] + 1).map(f => f.properties.id);
            selectedFeatureIds.addRange(newSelectedFeatures);
            return;
        }

        if (event.ctrlKey || event.metaKey) {
            if (selectedFeatureIds.contains(featureId)) {
                selectedFeatureIds.remove(featureId);
                return
            }
            selectedFeatureIds.add(featureId);
        } else {
            selectedFeatureIds.clear();
            selectedFeatureIds.add(featureId);
        }
    }

    onDeleteFeature = (feature) => {
        if (!this.state.isReadOnly) {
            if (!confirm(`Er du sikker på at du vil fjerne  ledning \n${feature.properties.fra_brønd}\n${feature.properties.til_brønd}\nfra projektet ?`)) {
                return;
            }
            this.props.featuresManager?.deleteFeatureAsync(this.props.skema, this.props.activeProject, feature);
            this.props.featuresManager?.hilite(0);
            this.updateData();

        } else {
            alert("Du kan ikke slette features i read-only tilstand.");
        }
    }
    onSetMethod = (pipeMethod) => {
        this.props.featuresManager?.setMethod(pipeMethod);
        this.updateData();
    }

    onSetTerrain = (pipeTerrain) => {
        this.props.featuresManager?.setTerrain(pipeTerrain);
        this.updateData();
    }

    render() {
        const {
            featuresManager,
            isReadOnly,
            onAutoZoomChange,
            onAddFeatureToggle,
            onTableRowClick,
            selectedFeatureIds,
            selectFeatureAtClick

        } = this.props;
        const { sortKey, sortDirection } = this.state;
        const detailText = `Ledninger: ${featuresManager.selectedCount()} / ${featuresManager.length()}`
        const selectedFeatureCount = featuresManager?.selectedFeatureIdsGet().count || 0;
        const selectedTxt = selectedFeatureCount === 1 ? "1 valgt" : selectedFeatureCount > 1 ? `${selectedFeatureCount} valgte` : "";
        const features = this.props.featuresManager?.sortFeatures(this.state.sortKey, this.state.sortDirection, this.state.isNumeric);
        const visibeTxt = isReadOnly ? "false" : "true";
        const labelTxt = selectFeatureAtClick ? "Klik i kort: Ledning tilføjes listen" : "Klik i kort: Ledning findes listen";
        const biSelectMapCheck = selectFeatureAtClick ? 'bi bi-plus-square' : 'bi  bi-info-circle';
        const biCheck = this.props.autoZoom ? 'bi bi-check2-circle small' : 'bi bi-circle small';
        return (
           <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 }}>
                
                {this.state.urlDialog && (
                    <UrlDialog
                        url={this.state.urlDialog}
                        onClose={() => this.setState({ urlDialog: '' })}
                    >  </UrlDialog>)
                }
                {this.state.showModal && !isReadOnly && (
                    <EditDialog
                        mouseClickXY={this.state.mouseClickXY}
                        onDataChanged={(featureId, bem, save) => {
                            if (!this.state.isReadOnly && save) {
                                featuresManager?.updateFeatureProperty(featureId, "bem", bem);
                                this.updateData();
                            }
                            this.setState({ showModal: false });
                        }}
                        feature={this.state.selectedFeature}
                    />
                )}
                <div className="d-flex flex-column" style={{ flex: '1 1 auto', minHeight: 0, cursor: 'pointer', border: '1px solid gray',  padding: '5px'}} >
                    <div className="row mb-2 align-items-end" style={{ flex: '0 0 auto' }} >
                        <div onClick={onAutoZoomChange} className="col-2">
                            <div
                                className="small mb-1"
                                style={{ fontSize: '0.75rem' }}
                                title="Antal i tilbudsliste/ i alt"  >
                                {detailText}
                            </div>
                            <div onClick={onAutoZoomChange} className="small align-items-bottom" >
                                <i
                                    className={biCheck}
                                    onClick={onAutoZoomChange}
                                    style={{ cursor: 'pointer', fontSize: '0.75rem' }}
                                    title="Auto zoom til valgt ledning" > Auto zoom </i>
                            </div>
                        </div>

                        {!isReadOnly && (
                            <div className="col-md-1 text-end">
                                <button
                                    aria-pressed={selectFeatureAtClick}
                                    className="btn btn-primary small ml-2 text-end"
                                    style={{ padding: '0.25rem 0.4rem', fontSize: '0.75rem', borderRadius: '0.2rem' }}
                                    id="udpegButton"
                                    data-bs-toggle="tooltip"
                                    data-bs-placement="top"
                                    title="Skift mellem at tilføje ledning eller vise i tabellen ved klik i kort"
                                    onClick={onAddFeatureToggle}>
                                    <i className={biSelectMapCheck} ></i>
                                </button>
                            </div>
                        )}
                        {!isReadOnly && (
                            <div className="col-md-2  mb-0 word-break" style={{ padding: '0.25rem 0.4rem', fontSize: '0.75rem', borderRadius: '0.2rem' }}>
                                <label style={{ fontSize: '0.75rem' }} >{labelTxt}</label>
                            </div>
                        )}
                        {!isReadOnly && (
                            <>
                                <div className="col-md-2">
                                    <label className="small mr-1">Reperationsmetode</label>
                                    <PipeMethodComponent
                                        showAdd={true}
                                        enableAdd={true}
                                        onAddMetode={(pipeMethod) => {
                                            this.onSetMethod(pipeMethod);
                                        }}
                                    >
                                    </PipeMethodComponent>
                                </div>
                                <div className="col-md-2">
                                    <label className="small mr-1">Terræn</label>
                                    <PipeTerrainComponent
                                        showAdd={true}
                                        enableAdd={true}
                                        onAddMetode={(pipeTerrain) => {
                                            this.onSetTerrain(pipeTerrain);
                                        }}
                                    >
                                    </PipeTerrainComponent>
                                </div>
                            </>
                        )}
                        {isReadOnly && (
                            <div className="col-md-7" >
                            </div>)}
                        <div className="col-md-2 small">
                            <p >{selectedTxt}</p>
                        </div>
                        <div className="col-md-1">
                           <ExcelExport onClickExportExcel={this.props.onClickExportExcel} />
                        </div>    

                    </div>
                    <div ref={this.tableContainerRef} style={{ cursor: 'pointer', flex: '1 1 auto', minHeight: '0', overflowY: 'auto', border: '1px solid gray' }} >
                        <table className="table table-striped table-bordered table-hover table-sm" >
                            <thead onClick={(e) => this.handleHeaderClick(e)}>
                                <tr style={styleObject.headerRow} >
                                    {this.columns.filter(col => col.visible === true).map((col, index) => (
                                        <th key={index}
                                            style={index === 0 || index === this.columns.length - 1 ? styleObject.tableHeaderSmall : styleObject.tableHeader} >
                                            {col.label}
                                            {sortKey === col.key && (
                                                <span className="ms-1">
                                                    {sortDirection === 'asc' ? '▲' : '▼'}
                                                </span>
                                            )}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody >
                                {features.map((feature, index) => {
                                    const videoClassName = feature.properties.filmfil ? 'bi bi-camera-video' : '';
                                    const biCheck = feature.properties.isSelected ? 'bi bi-check2-circle' : 'bi bi-circle';
                                    const pdfClassName = feature.properties.filmfil || feature.properties.tv_rapportnr ? 'bi bi-file-pdf' : '';
                                    const styleToUse = selectedFeatureIds.contains(feature.properties.id) ? styleObject.cellStyleLongTextBold : styleObject.cellStyleLongText; //fontWeight
                                    return (
                                        <tr
                                            key={index}
                                            ref={(el) => this.rowRefs[index] = el}
                                            onClick={(e) => {
                                                if (this.state.showModal) return;
                                                this.handleRowMultiSelect(feature, e);
                                                this.onRowClick(feature, index)
                                                onTableRowClick(feature, index, false);
                                            }}
                                            className="tableInfo"

                                            style={{
                                                border: selectedFeatureIds.contains(feature.properties.id) ? '4px solid rgb(0, 150, 130)' : '1px solid gray',
                                            }}
                                        >
                                            {!isReadOnly &&  (   
                                              <td
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    this.onDeleteFeature(feature)
                                                }}
                                                visible={visibeTxt}
                                                style={styleObject.cellStyle}>
                                                <i className="bi bi-trash"
                                                    readOnly={isReadOnly}
                                                    disabled={isReadOnly}
                                                >
                                                </i>
                                              </td>
                                            )}
                                            {!isReadOnly &&  (   
                                              <td
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    feature.properties.isSelected = !feature.properties.isSelected;
                                                    this.updateData();
                                                    //this.onCheckboxChange(feature.properties.id, !feature.properties.isSelected);
                                                }}
                                                visible={visibeTxt}>
                                                <i className={biCheck}
                                                    readOnly={isReadOnly}
                                                    disabled={isReadOnly}
                                                >
                                                </i>
                                              </td>
                                            )}
                                            <td style={styleToUse}>{feature.properties.fra_brønd}</td>
                                            <td style={styleToUse}>{feature.properties.fra_broend_dybde}</td>
                                            <td style={styleToUse}>{feature.properties.til_brønd}</td>
                                            <td style={styleToUse}>{feature.properties.til_broend_dybde}</td>
                                            <td style={styleToUse}>{feature.properties.system}</td>
                                            <td style={styleToUse}>{feature.properties.kategori}</td>
                                            <td style={styleToUse}>{feature.properties.materiale}</td>
                                            <td style={styleToUse}>{feature.properties.handelsmål}</td>
                                            <td style={styleToUse}>{feature.properties.længde}</td>
                                            <td style={styleToUse}>{feature.properties.fra_kote}</td>
                                            <td style={styleToUse}>{feature.properties.til_kote}</td>
                                            <td style={styleToUse}>{feature.properties.fysiskindeks}</td>


                                            <td style={styleToUse}>
                                                {/* {!isReadOnly && (<PipeMethodComponent

                                                    enableAdd={false}
                                                    disabled={this.state.showModal}
                                                    onChange={(e) => {
                                                        e.stopPropagation();
                                                        feature.properties.metode = e.target.value;;
                                                        this.updateData();
                                                    }}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                    }}
                                                    readOnly={this.state.showModal}
                                                    selected={feature.properties.metode}
                                                    showAdd={false}
                                                />
                                                )}
                                                {isReadOnly && feature.properties.metode} */}
                                                {feature.properties.metode}

                                            </td>
                                            <td style={styleToUse}>
                                                {/* {!isReadOnly && (<PipeTerrainComponent

                                                    disabled={this.state.showModal}
                                                    enableAdd={false}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                    }}
                                                    onChange={(e) => {
                                                        e.stopPropagation();
                                                        feature.properties.terraen = e.target.value;
                                                        this.updateData();
                                                    }}
                                                    readOnly={this.state.showModal}
                                                    selected={feature.properties.terraen}
                                                    showAdd={false}
                                                />

                                                )}
                                                {isReadOnly && feature.properties.terraen} */}
                                                {feature.properties.terraen}

                                            </td>
                                            <td style={styleToUse}>{feature.properties.antalstik_ledning}</td>
                                            {/* <td style={styleToUse} onClick={(e) => this.onBemClick(e, feature)} >{feature.properties.bem}</td> */}
                                            <td style={styleToUse}>{feature.properties.bem}</td>
                                            <td onClick={(e) => { 
                                                e.stopPropagation();
                                                this.handleVideoLink(feature.properties.ledningid)}}>
                                                <i className={videoClassName}  ></i>
                                            </td>
                                            <td onClick={(e) => { 
                                                e.stopPropagation();
                                                this.handlePdfLink(feature.properties.ledningid)}}>
                                                <i className={pdfClassName}  ></i>
                                            </td>
                                        </tr>
                                    );

                                }
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    }
}

export default FeatureTablePipe;
